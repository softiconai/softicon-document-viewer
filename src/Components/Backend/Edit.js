import { __ } from '@wordpress/i18n';
import { useEffect, useRef, useState } from '@wordpress/element';
import { BlockControls, BlockIcon, MediaPlaceholder, MediaReplaceFlow, useBlockProps } from '@wordpress/block-editor';
import { Notice } from '@wordpress/components';
import { dispatch, useSelect } from '@wordpress/data';
// copied from the shared softicon-tools folder by `npm run tools` (prebuild), edit it there
import useIframeAssets from '../../vendor/softicon-tools/hooks/useIframeAssets';
import Settings from './Settings/Settings';
import FileCard from './FileCard';
import { blockIcon } from '../../utils/icons';
import { accept, mimeTypes } from '../../utils/options';
import { buttonTextOf, cssVars, extOf, fileInfo, fromMedia, fromUrl, heightOf, toConfig } from '../../utils/functions';
import { viewers } from '../../viewer/viewers';
import { errorText, lightboxText, reasonOf } from '../../viewer/messages';
import guide from '../../utils/guide';

// what to do with a file the block cannot show
const oldFormat = ( ext ) => {
	if ( 'doc' === ext ) {
		return __( 'Old Word files (.doc) cannot be shown. Open the file in Word, save it as .docx and pick that file instead.', 'softicon-document-viewer' );
	}
	if ( 'ppt' === ext || 'pps' === ext || 'ppsx' === ext ) {
		return __( 'This kind of PowerPoint file cannot be shown. Open it in PowerPoint, save it as .pptx and pick that file instead.', 'softicon-document-viewer' );
	}
	return __( 'This file cannot be shown, so the page leaves the block out. Pick a PDF, DOCX, XLSX, XLS, PPTX or CSV file.', 'softicon-document-viewer' );
};

// Contents, Print and the page link are off in block.json, so blocks saved before 1.7.0 keep the toolbar they had;
// a block gets them on when its first file is picked
const NEW_BLOCK = { showContents: true, showPrint: true, showPageLink: true };

// once, after the file is picked: the next step for the way picked on the dashboard (utils/guide.js)
let guided = false;

// the live preview: the same viewer the page uses, opened in the block's .aldv_stage; it opens again when
// the file or a setting the viewer reads changes. Gives the reason the file could not be shown ('' while it can)
// and a spreadsheet's sheet names for the First sheet setting, and whether the viewer is open: React owns the
// block's class list, so the classes the viewer adds (aldv_open, aldv_ready) are set through useBlockProps too.
const usePreview = ( stage, configKey ) => {
	const [ failed, setFailed ] = useState( '' );
	const [ sheets, setSheets ] = useState( [] );
	const [ open, setOpen ] = useState( false );

	useEffect( () => {
		const el = stage.current;
		const config = configKey ? JSON.parse( configKey ) : null;
		const load = config && viewers[ config.viewer ];
		setFailed( '' );
		setOpen( false );
		if ( ! el || ! load ) {
			return;
		}
		let viewer;
		let closed = false;
		load()
			.then( ( { default: Viewer } ) => {
				if ( ! closed ) {
					viewer = new Viewer( el.parentElement, config, { onSheets: setSheets, editor: true } );
					return viewer.init().then( () => ! closed && setOpen( true ) );
				}
			} )
			.catch( ( error ) => {
				if ( closed ) {
					return;
				}
				viewer?.destroy();
				setOpen( false );
				setFailed( reasonOf( error, config.url, el.ownerDocument.defaultView ) );
				// eslint-disable-next-line no-console
				console.error( 'SoftIcon Document Viewer:', error );
			} );
		return () => {
			closed = true;
			viewer?.destroy();
		};
	}, [ stage, configKey ] );

	return { failed, sheets, open };
};

const Edit = ( { attributes, setAttributes } ) => {
	const { fileId, fileUrl, showDownload, lightbox, buttonText } = attributes;
	const [ error, setError ] = useState( '' );
	// a block installed from the inserter's search gets these only in the top window
	const assetsRef = useIframeAssets( [ 'softicon-document-viewer-style-css', 'softicon-document-viewer-editor-style-css' ] );
	const { mediaUrl, isPreview } = useSelect( ( select ) => ( {
		// a Media Library file's address now, the way the page uses it (the saved one may be from before a move)
		mediaUrl: fileId ? select( 'core' ).getMedia( fileId, { context: 'view' } )?.source_url : undefined,
		// the inserter's and the pattern previews: no file is opened there, only the card shows
		isPreview: select( 'core/block-editor' ).getSettings().isPreviewMode,
	} ), [ fileId ] );
	const file = fileInfo( { ...attributes, fileUrl: mediaUrl || fileUrl } );
	const stage = useRef();
	// Cells to show reaches the preview when the typing stops, not with every letter (each one reopens the file)
	const [ cellRange, setCellRange ] = useState( attributes.cellRange );
	useEffect( () => {
		const timer = setTimeout( () => setCellRange( attributes.cellRange ), 600 );
		return () => clearTimeout( timer );
	}, [ attributes.cellRange ] );
	// Download is in the file card and Fullscreen is not shown in the editor: turning them on or off does not reopen the file
	// a lightbox is as big as the screen, so a Fixed height from before does not apply
	const maxHeight = lightbox ? '' : attributes.maxHeight;
	const preview = file && ! isPreview ? { ...toConfig( file, { ...attributes, cellRange, maxHeight } ), download: true, fullscreen: true } : null;
	const { failed, sheets, open } = usePreview( stage, preview ? JSON.stringify( preview ) : '' );

	useEffect( () => {
		if ( ! guide || ! fileUrl || guided ) {
			return;
		}
		guided = true;
		dispatch( 'core/notices' ).createInfoNotice( 'shortcode' === guide
			? __( 'Your document is ready. Give it a title and click Publish, then copy its shortcode from the Shortcode panel in the sidebar.', 'softicon-document-viewer' )
			: __( 'Your document is ready. Choose the toolbar, size and colors in the sidebar, then click Publish.', 'softicon-document-viewer' ), { id: 'aldv-guide' } );
	}, [ fileUrl ] );

	// a new block gets the toolbar buttons that came in 1.7.0; Replace keeps the ones the block has
	const pick = ( patch ) => {
		setError( '' );
		setAttributes( fileUrl ? patch : { ...patch, ...NEW_BLOCK } );
	};

	const blockProps = useBlockProps( {
		ref: assetsRef,
		className: file ? 'aldv_viewer aldv_' + file.viewer + ( heightOf( maxHeight ) ? ' aldv_fixed' : '' ) + ( open ? ' aldv_open aldv_ready' : '' ) : undefined,
		style: file ? cssVars( { ...attributes, maxHeight } ) : undefined,
	} );

	const errorNotice = error && <Notice status="error" onRemove={ () => setError( '' ) }>{ error }</Notice>;

	if ( ! fileUrl ) {
		return <div { ...blockProps }>
			<MediaPlaceholder
				icon={ <BlockIcon icon={ blockIcon } /> }
				labels={ {
					title: __( 'Document Viewer', 'softicon-document-viewer' ),
					instructions: __( 'Upload or pick a PDF, Word (DOCX), Excel (XLSX, XLS), PowerPoint (PPTX) or CSV file, or paste a link to one.', 'softicon-document-viewer' ),
				} }
				allowedTypes={ mimeTypes }
				accept={ accept }
				onSelect={ ( media ) => pick( fromMedia( media ) ) }
				onSelectURL={ ( url ) => pick( fromUrl( url ) ) }
				onError={ setError }
				notices={ errorNotice || undefined }
			/>
		</div>;
	}

	return <>
		<Settings { ...{ attributes, setAttributes, file, sheets } } />

		<BlockControls group="other">
			<MediaReplaceFlow
				mediaId={ fileId || undefined }
				mediaURL={ fileUrl }
				allowedTypes={ mimeTypes }
				accept={ accept }
				onSelect={ ( media ) => pick( fromMedia( media ) ) }
				onSelectURL={ ( url ) => pick( fromUrl( url ) ) }
				onError={ setError }
				name={ __( 'Replace', 'softicon-document-viewer' ) }
			/>
		</BlockControls>

		<div { ...blockProps }>
			{ errorNotice }
			{ file
				? <>
					<FileCard file={ file } download={ showDownload } view={ lightbox ? buttonTextOf( buttonText ) || lightboxText().open : '' } />
					{ failed && <Notice status="warning" isDismissible={ false }>{ errorText( failed, true ) }</Notice> }
					{ /* the viewer fills this, React leaves its content alone */ }
					<div className="aldv_stage" ref={ stage } />
				</>
				: <Notice status="warning" isDismissible={ false }>{ oldFormat( extOf( fileUrl ) ) }</Notice> }
		</div>
	</>;
};

export default Edit;
