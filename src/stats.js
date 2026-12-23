// Statistics for visitors (includes/class-stats.php): an open when a viewer shows its document, and each click on a
// Download link, sent to aldv/v1/track with the document's signed name (config.stats). No cookie and nothing about
// the visitor: only the counts. includes/class-stats.php passes window.aldvView (the track endpoint).

export const send = ( stats, data, leaving = false ) => {
	const track = window.aldvView?.track;
	if ( ! track || ! stats?.sig ) {
		return;
	}
	const { doc, post, title, ext, sig } = stats;
	const body = JSON.stringify( { doc, post, title, ext, sig, ...data } );
	if ( leaving && window.navigator.sendBeacon ) {
		window.navigator.sendBeacon( track, new Blob( [ body ], { type: 'text/plain' } ) );
		return;
	}
	// no cookies go with it, the endpoint needs none
	fetch( track, { method: 'POST', body, credentials: 'omit', keepalive: true, headers: { 'Content-Type': 'application/json' } } ).catch( () => {} );
};

// a viewer showed its document: one open
export const opened = ( el, config ) => {
	if ( ! config?.stats || el.aldvStats ) {
		return;
	}
	el.aldvStats = true;
	send( config.stats, { view: 1 } );
};

// each click on a Download link of a block (on the page, in its lightbox, or given by an add-on); called once by
// src/view.js, so an add-on can import send() without counting twice
export const listen = () => document.addEventListener( 'click', ( event ) => {
	const link = event.target?.closest?.( 'a.aldv_download[href]' );
	const host = link?.closest( '[data-aldv]' );
	if ( ! host ) {
		return;
	}
	let config;
	try {
		config = JSON.parse( host.dataset.aldv || '{}' );
	} catch ( e ) {
		return;
	}
	send( config.stats, { download: 1 } );
} );
