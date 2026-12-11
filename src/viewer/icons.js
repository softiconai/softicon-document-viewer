// simple line icons, drawn for this plugin (the toolbar, the search bar, the lightbox and the contents panel)
const icon = ( path ) => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="${ path }" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

export const ICONS = {
	zoomOut: icon( 'M5 12h14' ),
	zoomIn: icon( 'M12 5v14M5 12h14' ),
	fullscreen: icon( 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5' ),
	exitFullscreen: icon( 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5' ),
	search: icon( 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5 20 20' ),
	prev: icon( 'M6 15l6-6 6 6' ),
	next: icon( 'M6 9l6 6 6-6' ),
	close: icon( 'M6 6l12 12M18 6L6 18' ),
	contents: icon( 'M4 5h16M4 5v14h16V5M9 5v14M12 9h5M12 12h5M12 15h3' ),
	print: icon( 'M7 9V4h10v5M7 17H5a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-2M7 14h10v6H7z' ),
	link: icon( 'M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1' ),
};
