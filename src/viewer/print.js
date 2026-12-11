// the frame of the last print, removed when the next one starts
let last = null;

const remove = () => {
	if ( last ) {
		last.cleanup.forEach( ( fn ) => fn() );
		last.frame.remove();
		last = null;
	}
};

// Prints a copy of the document made for paper, in a hidden frame of its own: the page around the block
// (the theme, menus, other blocks) is not printed. The frame runs no scripts (sandbox without allow-scripts);
// the plugin fills it from here. fill( frameDocument ) adds the content and returns what to undo afterwards
// (blob: urls to revoke). The frame goes when printing ends, or with the next print.
export default async function printCopy( doc, { title, css, fill } ) {
	remove();
	const frame = doc.createElement( 'iframe' );
	frame.className = 'aldv_print_frame';
	frame.setAttribute( 'aria-hidden', 'true' );
	frame.setAttribute( 'sandbox', 'allow-same-origin allow-modals' );
	frame.tabIndex = -1;
	// not display: none, which some browsers do not print
	Object.assign( frame.style, { position: 'fixed', right: '0', bottom: '0', width: '0', height: '0', border: '0', opacity: '0', pointerEvents: 'none' } );
	// a page of its own in standards mode (an empty frame's about:blank is in quirks mode)
	frame.srcdoc = '<!DOCTYPE html><html><head><meta charset="utf-8"></head><body></body></html>';
	const job = { frame, cleanup: [] };
	last = job;
	await new Promise( ( resolve ) => {
		frame.addEventListener( 'load', resolve, { once: true } );
		doc.body.append( frame );
	} );
	if ( last !== job ) {
		return;
	}

	const page = frame.contentDocument;
	const win = frame.contentWindow;
	if ( ! page || ! win ) {
		remove();
		throw new Error( 'No print frame' );
	}
	page.documentElement.lang = doc.documentElement.lang || '';
	page.documentElement.dir = doc.documentElement.dir || 'ltr';
	// the printed page's header shows this name
	page.title = title || '';
	const style = page.createElement( 'style' );
	style.textContent = css;
	page.head.append( style );
	job.cleanup.push( ...( ( await fill( page ) ) || [] ) );

	// every picture is loaded before the print dialog opens
	await Promise.all( [ ...page.images ].map( ( img ) => ( img.complete ? null : new Promise( ( done ) => {
		img.addEventListener( 'load', done, { once: true } );
		img.addEventListener( 'error', done, { once: true } );
	} ) ) ) );
	// a newer print started meanwhile: this one only gives its memory back
	if ( last !== job ) {
		job.cleanup.forEach( ( fn ) => fn() );
		return;
	}
	win.addEventListener( 'afterprint', () => setTimeout( () => last === job && remove(), 0 ) );
	win.focus();
	win.print();
}
