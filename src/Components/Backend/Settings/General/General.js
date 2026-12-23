import { __ } from '@wordpress/i18n';
import { useEffect, useState } from '@wordpress/element';
import { ExternalLink, RangeControl, SelectControl, TextControl } from '@wordpress/components';
import { HelpCards, Panel, ToggleRow } from '../../../../vendor/softicon-tools/components/Panels';
import { helpCards, videos } from '../../../../utils/options';
import { heightOf, startPageOf } from '../../../../utils/functions';
import { parseRange } from '../../../../viewer/range';
import { lightboxText } from '../../../../viewer/messages';
import { ProPanel } from '../../ProNotice';

// a link to the feature's short video on YouTube, at the bottom of its panel
const Video = ( { video } ) => <p className="aldvHelp aldvVideo">
	<ExternalLink href={ video.href }>{ __( 'Watch how it works', 'softicon-document-viewer' ) }</ExternalLink> ({ video.time })
</p>;

const General = ( { attributes, setAttributes, file, sheets = [] } ) => {
	const { showDownload, showFullscreen, showZoom, showSearch, showContents, showPrint, showPageLink, startPage, maxHeight, headerRow, firstSheet, cellRange, lightbox, buttonText } = attributes;
	// a range the viewer cannot read is left out, so the whole sheet shows
	const badRange = !! cellRange?.trim() && ! parseRange( cellRange );
	// zoom and search are for pages and slides (PDF, Word, PowerPoint); a table is read at its own size
	const zoomable = file && 'sheet' !== file.viewer;
	// bookmarks and pages for a PDF, headings for Word
	const hasContents = [ 'pdf', 'docx' ].includes( file?.viewer );
	const printable = file && 'pptx' !== file.viewer;
	// PDF pages and PowerPoint slides: a link to one, and the one the viewer opens at
	const paged = [ 'pdf', 'pptx' ].includes( file?.viewer );
	// the viewer scrolls its own box only with a fixed height or in a lightbox
	const ownBox = lightbox || !! heightOf( maxHeight );
	const slides = 'pptx' === file?.viewer;
	const set = ( key ) => ( val ) => setAttributes( { [ key ]: val } );
	// the field may be empty while a new number is typed; the attribute keeps the last good one
	const [ startText, setStartText ] = useState( String( startPage || 1 ) );
	useEffect( () => setStartText( ( text ) => ( '' === text || startPageOf( text ) === ( startPage || 1 ) ? text : String( startPage || 1 ) ) ), [ startPage ] );

	return <>
		<Panel id="help" title={ __( 'Help', 'softicon-document-viewer' ) }>
			<HelpCards cards={ helpCards } />
			<p className="aldvHelp">{ __( 'Email:', 'softicon-document-viewer' ) } <a href="mailto:softiconai@gmail.com">softiconai@gmail.com</a></p>
		</Panel>

		<Panel id="file" title={ __( 'File', 'softicon-document-viewer' ) }>
			{ file && <p className="aldvFile">
				<strong>{ file.name }</strong>
				<span className="aldvHelp">{ file.label }</span>
			</p> }
			<p className="aldvHelp">{ __( 'Change the file with Replace in the block toolbar.', 'softicon-document-viewer' ) }</p>

			<ToggleRow label={ __( 'Download button', 'softicon-document-viewer' ) } tip={ __( 'Lets visitors save the file.', 'softicon-document-viewer' ) } checked={ showDownload } onChange={ set( 'showDownload' ) } />
			{ 'pptx' === file?.viewer && <Video video={ videos.powerpoint } /> }
			{ 'pdf' === file?.viewer && <Video video={ videos.pdfLinks } /> }
		</Panel>

		<Panel id="lightbox" title={ __( 'Lightbox', 'softicon-document-viewer' ) }>
			<ToggleRow label={ __( 'Open in a lightbox', 'softicon-document-viewer' ) } tip={ __( 'The page shows only the file card with a button. The document opens over the page when a visitor clicks it.', 'softicon-document-viewer' ) } checked={ lightbox } onChange={ set( 'lightbox' ) } />
			{ lightbox && <TextControl
				label={ __( 'Button text', 'softicon-document-viewer' ) }
				value={ buttonText }
				placeholder={ lightboxText().open }
				maxLength={ 60 }
				className="aldvField"
				onChange={ set( 'buttonText' ) }
				__nextHasNoMarginBottom
				__next40pxDefaultSize
			/> }
			<p className="aldvHelp">{ lightbox
				? __( 'The preview below is what opens in the lightbox.', 'softicon-document-viewer' )
				: __( 'Good for a page with many files, or a long document a visitor may not need.', 'softicon-document-viewer' ) }</p>
			<Video video={ videos.lightbox } />
		</Panel>

		{ /* a lightbox has no Fullscreen button: it already fills the screen */ }
		{ ( ! lightbox || zoomable || printable ) && <Panel id="toolbar" title={ __( 'Toolbar', 'softicon-document-viewer' ) } badge={ hasContents || printable ? __( 'New', 'softicon-document-viewer' ) : undefined }>
			{ hasContents && <ToggleRow
				label={ __( 'Contents button', 'softicon-document-viewer' ) }
				tip={ 'pdf' === file.viewer
					? __( 'Opens a list beside the pages: the PDF\'s bookmarks and a small picture of every page. One click takes visitors to that part, so they read on instead of scrolling.', 'softicon-document-viewer' )
					: __( 'Opens a list of the Word file\'s headings beside the pages. One click takes visitors to that part. Shown when the file has headings (Heading 1 to 3).', 'softicon-document-viewer' ) }
				checked={ showContents }
				onChange={ set( 'showContents' ) }
			/> }
			{ printable && <ToggleRow
				label={ __( 'Print button', 'softicon-document-viewer' ) }
				tip={ 'sheet' === file.viewer
					? __( 'Prints the sheet as a clean table, with the header row on every sheet of paper. Visitors need no Excel. Not on phones.', 'softicon-document-viewer' )
					: __( 'Prints only the document, not the page around it. Visitors need no Word or PDF app. Not on phones.', 'softicon-document-viewer' ) }
				checked={ showPrint }
				onChange={ set( 'showPrint' ) }
			/> }
			{ ! lightbox && <ToggleRow label={ __( 'Fullscreen button', 'softicon-document-viewer' ) } tip={ __( 'Opens the document over the whole screen. Not shown in the editor.', 'softicon-document-viewer' ) } checked={ showFullscreen } onChange={ set( 'showFullscreen' ) } /> }
			{ zoomable && <ToggleRow label={ __( 'Zoom buttons', 'softicon-document-viewer' ) } tip={ __( 'Let visitors make the pages bigger or smaller.', 'softicon-document-viewer' ) } checked={ showZoom } onChange={ set( 'showZoom' ) } /> }
			{ zoomable && <ToggleRow label={ __( 'Search button', 'softicon-document-viewer' ) } tip={ __( 'Lets visitors find words in the document and jump from one result to the next. Ctrl+F (Cmd+F on a Mac) inside the viewer opens it too.', 'softicon-document-viewer' ) } checked={ showSearch } onChange={ set( 'showSearch' ) } /> }
			{ zoomable && <Video video={ videos.search } /> }
			{ ( hasContents || printable ) && <Video video={ videos.contents } /> }
		</Panel> }

		{ paged && <Panel id="pages" title={ slides ? __( 'Slides', 'softicon-document-viewer' ) : __( 'Pages', 'softicon-document-viewer' ) } badge={ __( 'New', 'softicon-document-viewer' ) }>
			<ToggleRow
				label={ slides ? __( 'Slide link button', 'softicon-document-viewer' ) : __( 'Page link button', 'softicon-document-viewer' ) }
				tip={ slides
					? __( 'Copies a link to the slide a visitor is looking at, so they can send someone straight to it. For files with more than one slide; not shown in the editor.', 'softicon-document-viewer' )
					: __( 'Copies a link to the page a visitor is reading, so they can send someone straight to it. For files with more than one page; not shown in the editor.', 'softicon-document-viewer' ) }
				checked={ showPageLink }
				onChange={ set( 'showPageLink' ) }
			/>
			<TextControl
				type="number"
				label={ slides ? __( 'Open at slide', 'softicon-document-viewer' ) : __( 'Open at page', 'softicon-document-viewer' ) }
				value={ startText }
				min={ 1 }
				max={ 2000 }
				onChange={ ( value ) => {
					setStartText( value );
					if ( '' !== value ) {
						setAttributes( { startPage: startPageOf( value ) } );
					}
				} }
				onBlur={ () => setStartText( String( startPage || 1 ) ) }
				disabled={ ! ownBox }
				help={ ( () => {
					if ( ! ownBox ) {
						return __( 'Turn on Fixed height or the Lightbox: the document then scrolls inside its own box and can open at a page.', 'softicon-document-viewer' );
					}
					// the preview of a lightbox shows the whole document, so it starts at the top
					if ( lightbox ) {
						return slides
							? __( 'The lightbox opens the slides at this slide. The preview here starts at the top.', 'softicon-document-viewer' )
							: __( 'The lightbox opens the document at this page. The preview here starts at the top.', 'softicon-document-viewer' );
					}
					return slides
						? __( 'The slides open at this slide. The page around them does not move.', 'softicon-document-viewer' )
						: __( 'The document opens at this page. The page around it does not move.', 'softicon-document-viewer' );
				} )() }
				className="aldvField"
				__nextHasNoMarginBottom
				__next40pxDefaultSize
			/>
			<p className="aldvHelp">{ __( 'Any link can open a page too: add #page=5 to this page\'s address.', 'softicon-document-viewer' ) }</p>
			<Video video={ videos.contents } />
		</Panel> }

		{ /* a lightbox is as big as the screen */ }
		{ ! lightbox && <Panel id="size" title={ __( 'Size', 'softicon-document-viewer' ) }>
			<ToggleRow
				label={ __( 'Fixed height', 'softicon-document-viewer' ) }
				tip={ __( 'Off: a PDF, Word or PowerPoint file shows in full and the page grows with it; a table scrolls inside a box of up to 720px. On: the document scrolls inside a box of this height.', 'softicon-document-viewer' ) }
				checked={ !! heightOf( maxHeight ) }
				onChange={ ( on ) => setAttributes( { maxHeight: on ? '600px' : '' } ) }
			/>
			{ /* stored as a CSS length ("600px"), so other units can come later without a new attribute */ }
			{ !! heightOf( maxHeight ) && <RangeControl
				label={ __( 'Height (px)', 'softicon-document-viewer' ) }
				value={ parseInt( maxHeight, 10 ) || 600 }
				min={ 200 }
				max={ 2000 }
				step={ 50 }
				onChange={ ( value ) => setAttributes( { maxHeight: ( value || 600 ) + 'px' } ) }
				__nextHasNoMarginBottom
				__next40pxDefaultSize
			/> }
			<p className="aldvHelp">{ __( 'Use Wide or Full width in the block toolbar for a larger viewer.', 'softicon-document-viewer' ) }</p>
		</Panel> }

		{ 'sheet' === file?.viewer && <Panel id="sheet" title={ __( 'Spreadsheet', 'softicon-document-viewer' ) }>
			<ToggleRow label={ __( 'First row is a header', 'softicon-document-viewer' ) } tip={ __( 'The first row stays at the top while visitors scroll. Off: the columns are named A, B, C.', 'softicon-document-viewer' ) } checked={ headerRow } onChange={ set( 'headerRow' ) } />

			{ /* the names come from the preview; a saved sheet that is gone from the file is still listed, so it can be changed */ }
			{ ( sheets.length > 1 || firstSheet ) && <SelectControl
				label={ __( 'Sheet shown first', 'softicon-document-viewer' ) }
				value={ firstSheet }
				options={ [
					{ value: '', label: __( 'The first sheet', 'softicon-document-viewer' ) },
					...sheets.map( ( name ) => ( { value: name, label: name } ) ),
					...( firstSheet && ! sheets.includes( firstSheet ) ? [ { value: firstSheet, label: firstSheet } ] : [] ),
				] }
				onChange={ set( 'firstSheet' ) }
				__nextHasNoMarginBottom
				__next40pxDefaultSize
			/> }

			<TextControl
				label={ __( 'Cells to show', 'softicon-document-viewer' ) }
				value={ cellRange }
				placeholder="A1:F20"
				help={ badRange
					? __( 'Write the cells the way Excel does: A1:F20, whole columns A:F or whole rows 5:40.', 'softicon-document-viewer' )
					: __( 'Only these cells of the first sheet, without sheet tabs. Empty: the whole sheet. Also whole columns (A:F) or rows (5:40).', 'softicon-document-viewer' ) }
				className={ 'aldvRange' + ( badRange ? ' aldvBadRange' : '' ) }
				onChange={ set( 'cellRange' ) }
				__nextHasNoMarginBottom
				__next40pxDefaultSize
			/>
			<Video video={ videos.cells } />
		</Panel> }

		{ /* in SoftIcon Document Viewer Pro; with Pro active these are empty and its own panels follow (aldv.block.inspector) */ }
		<ProPanel
			id="protect"
			title={ __( 'Protection', 'softicon-document-viewer' ) }
			text={ __( 'Turn off download, printing and text copying, and keep the file\'s address out of the page: the viewer reads it through a private link that runs out in minutes.', 'softicon-document-viewer' ) }
		/>
		<ProPanel
			id="watermark"
			title={ __( 'Watermark', 'softicon-document-viewer' ) }
			text={ __( 'Your text over every page, with the logged-in visitor\'s name or email if you like, so a screenshot shows where it came from.', 'softicon-document-viewer' ) }
		/>
		<ProPanel
			id="lead"
			title={ __( 'Lead gate', 'softicon-document-viewer' ) }
			text={ __( 'Ask for a name and email before the document opens or before its download, and see who read it, how often each file is opened and which pages are read, all on your own site.', 'softicon-document-viewer' ) }
		/>
		<ProPanel
			id="access"
			title={ __( 'Who can see', 'softicon-document-viewer' ) }
			text={ __( 'Show the document only to logged-in users or to chosen roles. Everyone else sees your message and a Log in link, and the page holds no link to the file for them.', 'softicon-document-viewer' ) }
		/>
		<ProPanel
			id="password"
			title={ __( 'Password', 'softicon-document-viewer' ) }
			text={ __( 'Ask for a password before the document shows. Only a hash of it is saved, wrong guesses are slowed down, and visitors stay unlocked for the hours you choose.', 'softicon-document-viewer' ) }
		/>
		<ProPanel
			id="logo"
			title={ __( 'Logo', 'softicon-document-viewer' ) }
			text={ __( 'Your own logo in the viewer\'s toolbar, with a link, on the left or right and at the size you like. Set it once for the site, change it per document.', 'softicon-document-viewer' ) }
		/>
	</>;
};

export default General;
