<?php
if ( ! defined( 'ABSPATH' ) ) {
	exit; // Exit if accessed directly
}

// the list is drawn by includes/class-library.php, also for [softicon_document_library]
echo ALDV_Document_Viewer\Library::render( $attributes ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- escaped where it is made
