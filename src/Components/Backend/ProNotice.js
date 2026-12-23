// the free plugin: where a Pro setting would be, a short card that it is in Pro, with a link to the dashboard.
// Only the note lives here, never the Pro code (WordPress.org guideline 5); Pro hides these and adds its own panels
// through the aldv.block.inspector filter. includes/class-block.php passes window.aldvEditor.
import { __ } from '@wordpress/i18n';
import { ExternalLink } from '@wordpress/components';
import { SVG, Path } from '@wordpress/primitives';
import { Panel } from '../../vendor/softicon-tools/components/Panels';

export const editorInfo = window.aldvEditor || {};

const crown = <SVG viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
	<Path d="M3 7.5l4.5 3.5L12 4.5l4.5 6.5L21 7.5l-2 10.5H5zm2.6 12h12.8V21H5.6z" />
</SVG>;

const ProNotice = ( { text, href } ) => <div className="aldvProNotice">
	<p className="aldvProNoticeHead">
		<span className="aldvProNoticeCrown">{ crown }</span>
		{ __( 'Pro feature', 'softicon-document-viewer' ) }
	</p>
	<p className="aldvProNoticeText">{ text }</p>
	{ /* a new tab, so nothing in the editor is lost; editors who cannot open the dashboard get no link */ }
	{ href && <ExternalLink href={ href } className="aldvProNoticeLink">{ __( 'Unlock with Pro', 'softicon-document-viewer' ) }</ExternalLink> }
</div>;

// a whole Pro panel in the free plugin: its title with a small "Pro" badge, and the note as its only content.
// Pro (editorInfo.pro) shows nothing here, its own panel takes the place.
export const ProPanel = ( { id, title, text } ) => editorInfo.pro ? null : <Panel id={ id } title={ title } badge={ __( 'Pro', 'softicon-document-viewer' ) }>
	<ProNotice href={ editorInfo.pricing } text={ text } />
</Panel>;

export default ProNotice;
