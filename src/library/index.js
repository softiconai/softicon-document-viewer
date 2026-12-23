// the Document Library block; the list itself comes from includes/class-library.php
import { registerBlockType } from '@wordpress/blocks';
import metadata from './block.json';
import Edit, { icon } from './Edit';
import './style.scss';
import './editor.scss';

registerBlockType( metadata, {
	icon,
	edit: Edit,
	// Dynamic block, the markup comes from render.php.
	save: () => null,
} );
