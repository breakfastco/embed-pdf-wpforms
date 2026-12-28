(function( epdfWf, undefined ) {

	// Spin up script. Initializes all the viewers after the ESM bootstrap loads.
	window.addEventListener( 'epdf_wf_pdfjs_worker_set', function(e) {
		initViewers();
		maybeObserveBlockEditor();
	});

	/**
	 * Private Members
	 *
	 * All are keyed by viewerKey() because field IDs are only unique within a
	 * form, and a page can contain more than one form.
	 */
	var pdfDocs = {};
	var pdfLoadingTasks = {};
	var pdfRenders = {};
	// Matches only this plugin's viewers. Embed PDF for Gravity Forms uses the same classes.
	const viewerSelector = '.epdf-container canvas.epdf[id^="wpforms-"]';
	// Viewers showing all pages, see showAllPages().
	var pdfStacks = {};

	/**
	 * Private Methods
	 */

	function initViewers() {
		document.querySelectorAll( viewerSelector ).forEach( function( el ) {
			loadPreview( el.dataset.field, el.dataset.form );
		});
	}

	/**
	 * The block editor inserts form previews after this script runs, and
	 * replaces them each time block settings change. No WPForms events the viewer can use
	 * fire there, so watch the document for new viewers.
	 *
	 * @returns void
	 */
	function maybeObserveBlockEditor() {
		if ( ! epdf_wf_pdf_viewer_strings.is_block_editor ) {
			return;
		}
		// Each canvas is loaded once. Rendering also changes the document.
		var seen = new WeakSet( document.querySelectorAll( viewerSelector ) );
		new MutationObserver( function() {
			document.querySelectorAll( viewerSelector ).forEach( function( el ) {
				if ( seen.has( el ) ) {
					return;
				}
				seen.add( el );
				loadPreview( el.dataset.field, el.dataset.form );
			});
		}).observe( document.documentElement, { childList: true, subtree: true } );
	}

	/**
	 * Identifies a viewer among all forms on the page.
	 *
	 * @param {string|number} fieldId
	 * @param {string|number} formId
	 * @returns {string}
	 */
	function viewerKey( fieldId, formId ) {
		return formId + '_' + fieldId;
	}

	function canvasElement( fieldId, formId ) {
		return document.querySelector( '.epdf-container canvas.epdf#wpforms-' + formId + '-canvas_' + fieldId );
	}

	function loadPreview( fieldId, formId ) {
		var epdfInstance = canvasElement( fieldId, formId );
		var key = viewerKey( fieldId, formId );
		if ( 'undefined' === typeof epdfInstance || null === epdfInstance ) {
			// Something is wrong, spin up data for this this preview is missing.
			if ( epdf_wf_pdf_viewer_strings.script_debug ) {
				console.error( '[Embed PDF for WPForms] loadPreview( ' + fieldId + ' ) failed, spin up data missing' );
			}
			return;
		}

		var urlEl = document.getElementById( 'wpforms-' + formId + '-field_' + fieldId );
		if ( null === urlEl || '' === urlEl.value ) {
			// There is no PDF to load.
			if ( epdf_wf_pdf_viewer_strings.script_debug ) {
				console.error( '[Embed PDF for WPForms] loadPreview( ' + fieldId + ' ) failed, no PDF URL' );
			}
			return;
		}

		const controls = {
			'prev': 'onPrevPage',
			'next': 'onNextPage',
			'zoom_in': 'onZoomIn',
			'zoom_out': 'onZoomOut'
		};
		Object.keys(controls).forEach(function(control){
			var el = document.getElementById( epdfInstance.id + '_' + control);
			if ( el ) {
				el.addEventListener('click', epdfWf[controls[control]]);
			}
		});

		/**
		 * Asynchronously downloads PDF.
		 */
		if ( pdfLoadingTasks[key] ) {
			pdfLoadingTasks[key].destroy();
			removeStack( key );
		}
		var loadingTask = pdfjsLib.getDocument({ url: urlEl.value, verbosity: 0 });
		pdfLoadingTasks[key] = loadingTask;
		loadingTask.promise.then(function(pdfDoc_) {
			if ( pdfLoadingTasks[key] !== loadingTask ) {
				// A newer load replaced this one.
				return;
			}
			pdfDocs[key] = pdfDoc_;
			document.getElementById( epdfInstance.id + '_page_count').textContent = pdfDocs[key].numPages;
			pdfDocs[key].currentScaleValue = epdfInstance.dataset.initialScale;

			if ( isStacked( epdfInstance ) ) {
				showAllPages( epdfInstance );
				return;
			}

			// Blow up the canvas to 100% width before rendering
			epdfInstance.style.width = '100%';

			// Initial/first page rendering
			renderPage(epdfInstance, Number(epdfInstance.dataset.pageNum));

			// Disable the Previous or Next buttons depending on page count.
			togglePrevNextButtons(epdfInstance);
		}).catch(function(error){
			if ( pdfLoadingTasks[key] !== loadingTask ) {
				// A newer load replaced this one, this is not a failure.
				return;
			}
			if ( epdf_wf_pdf_viewer_strings.script_debug ) {
				console.error( '[Embed PDF for WPForms] Preview failed.' );
				console.error( error );
			}
			// Display an error on the front-end.

			const el = document.querySelector('#wpforms-' + formId + '-field_' + fieldId + '-container');
			if ( el && error.message ) {
				const { __ } = wp.i18n;
				var msg = '<p><b>' + __( 'PDF Viewer Error:', 'embed-pdf-wpforms' ) + '</b> ' + error.message;
				if ( epdf_wf_pdfjs_strings.is_user_logged_in ) {
					msg += ' <a href="https://breakfastco.xyz/embed-pdf-for-wpforms/#troubleshooting">' + __( 'Troubleshooting →', 'embed-pdf-wpforms' ) + '</a>';
				}
				msg += '</p>';
				// Don't rewrite innerHTML, that replaces the canvas with a new one.
				el.insertAdjacentHTML( 'beforeend', msg );
			}
			// Hide the broken controls.
			if ( el ) {
				el.querySelectorAll( '.epdf-controls-container, .epdf-container' ).forEach( function( controlEl ) { controlEl.style.display ='none'; });
			}
		});
	}

	/**
	 * Get page info from document, resize canvas accordingly, and render page.
	 * Replaces a render in progress because pdf.js will not draw on the same
	 * canvas twice at once.
	 *
	 * @param {HTMLCanvasElement} epdfInstance
	 * @param {number} pageNum Page number.
	 * @returns void
	 */
	function renderPage( epdfInstance, pageNum ) {
		if ( isNaN( Number(pageNum) ) ) {
			pageNum = 1;
		}
		var key = viewerKey( epdfInstance.dataset.field, epdfInstance.dataset.form );
		var pdfDoc = pdfDocs[key];
		if ( pdfRenders[key] && pdfRenders[key].task ) {
			pdfRenders[key].task.cancel();
		}
		var render = { task: null };
		pdfRenders[key] = render;

		// Using promise to fetch the page
		pdfDoc.getPage(pageNum).then(function(page) {
			if ( pdfRenders[key] !== render ) {
				// A newer render replaced this one.
				return;
			}
			var viewport = page.getViewport({scale: pdfDoc.currentScaleValue});
			var transform = sizeCanvas( epdfInstance, viewport );
			epdfInstance.style.width = Math.floor( viewport.width ) + 'px';

			// Render PDF page into canvas context (pdf.js v4+ requires canvas).
			render.task = page.render({
				canvasContext: epdfInstance.getContext('2d'),
				canvas: epdfInstance,
				transform: transform,
				viewport: viewport
			});

			// Wait for rendering to finish
			return render.task.promise.then(function() {
				// Dispatch an event after a page render.
				const event = new CustomEvent( 'epdf_wf_render_page', {
					detail: {
						page: epdfInstance.dataset.pageNum,
						scale: pdfDoc.currentScaleValue,
					},
				});
				window.dispatchEvent(event);
			});
		}).catch(function(error) {
			// Canceling a render rejects its promise.
			if ( pdfRenders[key] === render ) {
				logRenderError( error );
			}
		});

		// Update page counters
		document.getElementById( epdfInstance.id + '_page_num').textContent = pageNum;
	}

	/**
	 * Sets the number of pixels in a canvas to match the screen. Phones and
	 * other high resolution screens have more than one pixel per CSS pixel, and
	 * PDFs look blurry without them. The displayed size is set in CSS.
	 *
	 * @param {HTMLCanvasElement} canvas
	 * @param {Object} viewport A pdf.js page viewport.
	 * @returns {Array} The transform pdf.js needs to fill the canvas.
	 */
	function sizeCanvas( canvas, viewport ) {
		// Large canvases use a lot of memory, and iOS will not draw them.
		var ratio = Math.min(
			window.devicePixelRatio || 1,
			Math.sqrt( maxCanvasPixels() / ( viewport.width * viewport.height ) )
		);
		canvas.width = Math.floor( viewport.width * ratio );
		canvas.height = Math.floor( viewport.height * ratio );
		return [ ratio, 0, 0, ratio, 0, 0 ];
	}

	/**
	 * Half of the 16,777,216 pixel limit in Safari on iOS because viewers
	 * showing all pages draw several at once.
	 */
	function maxCanvasPixels() {
		return 8388608;
	}

	/**
	 * Does this viewer show every page stacked vertically?
	 *
	 * @param {HTMLCanvasElement} epdfInstance
	 * @returns {boolean}
	 */
	function isStacked( epdfInstance ) {
		return 'true' === epdfInstance.dataset.showAllPages;
	}

	/**
	 * Adds a canvas for each page after the first. Pages are drawn as they
	 * approach the viewport and cleared after they leave it because browsers
	 * limit the memory canvases can use, and long PDFs would exceed it.
	 *
	 * @param {HTMLCanvasElement} epdfInstance The canvas for page one.
	 * @returns void
	 */
	function showAllPages( epdfInstance ) {
		var key = viewerKey( epdfInstance.dataset.field, epdfInstance.dataset.form );
		var pdfDoc = pdfDocs[key];

		// Page one's size is the estimate for pages not yet drawn.
		pdfDoc.getPage( 1 ).then( function( firstPage ) {
			if ( pdfDocs[key] !== pdfDoc ) {
				return;
			}
			removeStack( key );
			var size = firstPage.getViewport( { scale: 1 } );
			var stack = { pdfDoc: pdfDoc, pages: [] };
			var previous = epdfInstance;
			for ( var num = 1; num <= pdfDoc.numPages; num++ ) {
				var canvas = epdfInstance;
				if ( num > 1 ) {
					canvas = document.createElement( 'canvas' );
					canvas.className = 'epdf-page';
					previous.after( canvas );
					previous = canvas;
				}
				var page = { num: num, canvas: canvas, width: size.width, height: size.height, near: false, renderTask: null, renderId: 0 };
				stack.pages.push( page );
				sizeStackedPage( page, pdfDoc.currentScaleValue );
				clearStackedPage( page );
			}
			stack.observer = new IntersectionObserver( function( entries ) {
				entries.forEach( function( entry ) {
					var page = stack.pages.find( function( p ) { return p.canvas === entry.target; } );
					if ( page.near === entry.isIntersecting ) {
						return;
					}
					page.near = entry.isIntersecting;
					if ( page.near ) {
						renderStackedPage( stack, page );
					} else {
						clearStackedPage( page );
					}
				});
			}, { rootMargin: '100% 0px' } );
			pdfStacks[key] = stack;
			stack.pages.forEach( function( page ) {
				stack.observer.observe( page.canvas );
			});
		}).catch( logRenderError );
	}

	/**
	 * Sets the displayed size of a page, whether or not it is drawn.
	 */
	function sizeStackedPage( page, scale ) {
		page.canvas.style.width = Math.floor( page.width * scale ) + 'px';
		page.canvas.style.aspectRatio = page.width + ' / ' + page.height;
	}

	/**
	 * Draws one page of a viewer showing all pages.
	 */
	function renderStackedPage( stack, page ) {
		clearStackedPage( page );
		var renderId = page.renderId;
		stack.pdfDoc.getPage( page.num ).then( function( pdfPage ) {
			// Has the page been cleared or drawn again since?
			if ( renderId !== page.renderId ) {
				return;
			}
			var scale = Number( stack.pdfDoc.currentScaleValue );
			var size = pdfPage.getViewport( { scale: 1 } );
			var viewport = pdfPage.getViewport( { scale: scale } );
			page.width = size.width;
			page.height = size.height;
			sizeStackedPage( page, scale );
			var transform = sizeCanvas( page.canvas, viewport );
			page.renderTask = pdfPage.render( {
				canvasContext: page.canvas.getContext( '2d' ),
				canvas: page.canvas,
				transform: transform,
				viewport: viewport
			} );
			return page.renderTask.promise.then( function() {
				window.dispatchEvent( new CustomEvent( 'epdf_wf_render_page', {
					detail: {
						page: String( page.num ),
						scale: stack.pdfDoc.currentScaleValue,
					},
				}));
			});
		}).catch( function( error ) {
			// Canceling a render rejects its promise.
			if ( renderId === page.renderId ) {
				logRenderError( error );
			}
		});
	}

	/**
	 * Stops drawing a page and frees its memory. The page keeps its size.
	 */
	function clearStackedPage( page ) {
		page.renderId++;
		if ( page.renderTask ) {
			page.renderTask.cancel();
			page.renderTask = null;
		}
		page.canvas.width = 0;
		page.canvas.height = 0;
	}

	/**
	 * Removes the canvases added by showAllPages().
	 */
	function removeStack( key ) {
		var stack = pdfStacks[key];
		if ( ! stack ) {
			return;
		}
		stack.observer.disconnect();
		stack.pages.forEach( function( page ) {
			clearStackedPage( page );
			if ( page.num > 1 ) {
				page.canvas.remove();
			}
		});
		delete pdfStacks[key];
	}

	function logRenderError( error ) {
		if ( epdf_wf_pdf_viewer_strings.script_debug ) {
			console.error( '[Embed PDF for WPForms] Rendering a page failed.' );
			console.error( error );
		}
	}

	/**
	 * Draws a viewer again after its scale changes.
	 *
	 * @param {HTMLCanvasElement} epdfInstance
	 * @returns void
	 */
	function renderScale( epdfInstance ) {
		if ( ! isStacked( epdfInstance ) ) {
			renderPage( epdfInstance, Number( epdfInstance.dataset.pageNum ) );
			return;
		}
		var stack = pdfStacks[viewerKey( epdfInstance.dataset.field, epdfInstance.dataset.form )];
		if ( ! stack ) {
			return;
		}
		stack.pages.forEach( function( page ) {
			sizeStackedPage( page, stack.pdfDoc.currentScaleValue );
			if ( page.near ) {
				renderStackedPage( stack, page );
			}
		});
	}

	function scaleDeltaDefault() {
		return 1.1;
	}

	function scaleMax() {
		return 10.0;
	}

	function scaleMin() {
		return 0.25;
	}

	function togglePrevNextButtons( epdfInstance ) {
		document.getElementById( epdfInstance.id + '_prev').disabled = ( 1 == epdfInstance.dataset.pageNum );
		document.getElementById( epdfInstance.id + '_next').disabled = ( epdfInstance.dataset.pageNum == pdfDocs[viewerKey( epdfInstance.dataset.field, epdfInstance.dataset.form )].numPages );
	}

	/**
	 * Public Methods
	 */

	/**
	 * Handler for the Previous Page button.
	 * 
	 * @param {*} e 
	 * @returns 
	 */
	epdfWf.onPrevPage = function(e) {
		var epdfInstance = canvasElement( e.target.dataset.field, e.target.dataset.form );
		if (Number(epdfInstance.dataset.pageNum) <= 1) {
			return;
		}
		epdfInstance.dataset.pageNum--;
		renderPage(epdfInstance, Number(epdfInstance.dataset.pageNum));
		togglePrevNextButtons(epdfInstance);
	}

	/**
	 * Handler for the Next Page button.
	 * 
	 * @param {*} e 
	 * @returns 
	 */
	epdfWf.onNextPage = function(e) {
		var epdfInstance = canvasElement( e.target.dataset.field, e.target.dataset.form );
		if (Number(epdfInstance.dataset.pageNum) >= pdfDocs[viewerKey( e.target.dataset.field, e.target.dataset.form )].numPages) {
			return;
		}
		epdfInstance.dataset.pageNum++;
		renderPage(epdfInstance, Number(epdfInstance.dataset.pageNum));
		togglePrevNextButtons(epdfInstance);
	}

	/**
	 * Handler for the Zoom In button.
	 * 
	 * @param {*} e 
	 * @returns 
	 */
	epdfWf.onZoomIn = function(e) {
		var epdfInstance = canvasElement( e.target.dataset.field, e.target.dataset.form );
		let newScale = pdfDocs[viewerKey( e.target.dataset.field, e.target.dataset.form )].currentScaleValue;
		newScale = (newScale * scaleDeltaDefault()).toFixed(2);
		newScale = Math.ceil(newScale * 10) / 10;
		newScale = Math.min(scaleMax(), newScale);
		pdfDocs[viewerKey( e.target.dataset.field, e.target.dataset.form )].currentScaleValue = newScale;
		renderScale( epdfInstance );

		// Dispatch an event about the new scale value.
		const event = new CustomEvent( 'epdf_wf_scale_value', { detail: newScale });
		window.dispatchEvent(event);
	}

	/**
	 * Handler for the Zoom Out button.
	 * 
	 * @param {*} e 
	 * @returns 
	 */
	epdfWf.onZoomOut = function(e) {
		var epdfInstance = canvasElement( e.target.dataset.field, e.target.dataset.form );
		let newScale = pdfDocs[viewerKey( e.target.dataset.field, e.target.dataset.form )].currentScaleValue;
		newScale = (newScale / scaleDeltaDefault()).toFixed(2);
		newScale = Math.floor(newScale * 10) / 10;
		newScale = Math.max(scaleMin(), newScale);
		pdfDocs[viewerKey( e.target.dataset.field, e.target.dataset.form )].currentScaleValue = newScale;
		renderScale( epdfInstance );

		// Dispatch an event about the new scale value.
		const event = new CustomEvent( 'epdf_wf_scale_value', { detail: newScale });
		window.dispatchEvent(event);
	}

	// If the module finished before this classic script registered its listener.
	// Runs last because it needs the members defined above.
	if ( 'undefined' !== typeof pdfjsLib ) {
		initViewers();
		maybeObserveBlockEditor();
	}

}( window.epdfWf = window.epdfWf || {} ));
