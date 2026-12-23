<?php
namespace ALDV_Document_Viewer;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class Block {

	const NAME = 'softicon/document-viewer';

	// extension => viewer and MIME types; the same list is in src/utils/options.js
	const TYPES = array(
		'pdf'  => array(
			'viewer' => 'pdf',
			'mimes'  => array( 'application/pdf' ),
		),
		'docx' => array(
			'viewer' => 'docx',
			'mimes'  => array( 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ),
		),
		'xlsx' => array(
			'viewer' => 'sheet',
			'mimes'  => array( 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ),
		),
		'xls'  => array(
			'viewer' => 'sheet',
			'mimes'  => array( 'application/vnd.ms-excel' ),
		),
		'csv'  => array(
			'viewer' => 'sheet',
			'mimes'  => array( 'text/csv' ),
		),
		'pptx' => array(
			'viewer' => 'pptx',
			'mimes'  => array( 'application/vnd.openxmlformats-officedocument.presentationml.presentation' ),
		),
	);

	public function __construct() {
		add_action( 'init', array( $this, 'register' ) );
		add_action( 'enqueue_block_editor_assets', array( $this, 'editor_info' ) );
		add_filter( 'block_editor_settings_all', array( $this, 'no_inspector_tabs' ) );
	}

	public function register() {
		register_block_type( ALDV_PLUGIN_PATH . 'build' );
	}

	// only in the block editor: whether Pro is active, and where its Pricing is (for the Pro notes, src/Components/Backend/ProNotice.js)
	public function editor_info() {
		$editor = 'window.aldvEditor = ' . wp_json_encode(
			array(
				'pro'     => Dashboard::is_pro(),
				'locked'  => Dashboard::locked(),
				// the dashboard's Pricing tab; it is for admins, other editors see the notes without a link
				'pricing' => current_user_can( 'manage_options' ) ? Dashboard::url( 'pricing' ) : '',
			)
		) . ';';
		wp_add_inline_script( generate_block_asset_handle( self::NAME, 'editorScript' ), $editor, 'before' );
	}

	// the block has its own General and Style tabs, not WordPress's Settings/Styles tabs
	public function no_inspector_tabs( $settings ) {
		$tabs                           = isset( $settings['blockInspectorTabs'] ) && is_array( $settings['blockInspectorTabs'] ) ? $settings['blockInspectorTabs'] : array();
		$tabs[ self::NAME ]             = false;
		$settings['blockInspectorTabs'] = $tabs;
		return $settings;
	}

	// a media id becomes its file only when it is unattached, on a public post, or editable by this post's author:
	// otherwise a contributor could try ids to find files of private drafts. A file SoftIcon Document Viewer Pro keeps
	// hidden (hidden()) is only for authors who may edit it, else a contributor could put its id in a draft and read its
	// address in the preview, without the password or the role. A post without an author (made by code or an import)
	// counts as the site's own: only editors can change it. Outside a post (the REST block renderer) never
	public static function may_use( $id ) {
		$post   = (int) get_the_ID();
		$author = $post ? (int) get_post_field( 'post_author', $post ) : 0;
		if ( self::hidden( $id ) ) {
			return $post && ( ! $author || user_can( $author, 'edit_post', $id ) );
		}
		$parent = (int) wp_get_post_parent_id( $id );
		if ( ! $parent || is_post_publicly_viewable( $parent ) ) {
			return true;
		}
		return $author && user_can( $author, 'edit_post', $id );
	}

	// whether Pro marked the file hidden: a block or shortcode shows it behind a password, Who can see, the Lead gate or
	// a hidden address (includes/pro/class-files.php). Read here, so the marks still count while only this plugin runs
	public static function hidden( $id ) {
		return (bool) get_post_meta( (int) $id, '_aldv_hidden', false );
	}

	// Who can see and a password are SoftIcon Document Viewer Pro's: without it such a block shows a short note
	// (src/render.php), never the file, rather than the document to everyone
	public static function restricted( $attributes ) {
		return ! Dashboard::is_pro() && ( ! empty( $attributes['passwordHash'] ) || ( ! empty( $attributes['accessWho'] ) && 'all' !== $attributes['accessWho'] ) );
	}

	// lower-case extension, without a query string
	public static function extension( $url ) {
		$path = wp_parse_url( (string) $url, PHP_URL_PATH );
		return strtolower( pathinfo( is_string( $path ) ? $path : '', PATHINFO_EXTENSION ) );
	}

	// url, name, extension and viewer, or null; a media library file wins over the saved url (site moves)
	public static function file( $attributes ) {
		$id   = isset( $attributes['fileId'] ) ? absint( $attributes['fileId'] ) : 0;
		$name = isset( $attributes['fileName'] ) ? trim( wp_strip_all_tags( (string) $attributes['fileName'] ) ) : '';
		$url  = '';

		if ( $id && self::may_use( $id ) ) {
			$attached = wp_get_attachment_url( $id );
			$ext      = $attached ? self::extension( $attached ) : '';
			if ( isset( self::TYPES[ $ext ] ) && in_array( get_post_mime_type( $id ), self::TYPES[ $ext ]['mimes'], true ) ) {
				$url = $attached;
			}
		} elseif ( $id && self::hidden( $id ) ) {
			// a hidden file this author may not use: not by its saved address either
			return null;
		}

		if ( '' === $url && ! empty( $attributes['fileUrl'] ) ) {
			$url = esc_url_raw( (string) $attributes['fileUrl'] );
			// the address of a hidden Media Library file, saved without its id, follows the same rule
			$uploads = wp_get_upload_dir();
			$found   = 0 === strpos( set_url_scheme( $url, 'http' ), set_url_scheme( $uploads['baseurl'], 'http' ) . '/' ) ? attachment_url_to_postid( $url ) : 0;
			if ( $found && self::hidden( $found ) && ! self::may_use( $found ) ) {
				return null;
			}
		}

		$ext = self::extension( $url );
		if ( '' === $url || ! isset( self::TYPES[ $ext ] ) ) {
			return null;
		}

		return array(
			'url'    => $url,
			'name'   => '' !== $name ? $name : rawurldecode( wp_basename( (string) wp_parse_url( $url, PHP_URL_PATH ) ) ),
			'ext'    => $ext,
			'viewer' => self::TYPES[ $ext ]['viewer'],
		);
	}

	// what the file card calls the file
	public static function type_label( $ext ) {
		$labels = array(
			'pdf'  => __( 'PDF document', 'softicon-document-viewer' ),
			'docx' => __( 'Word document', 'softicon-document-viewer' ),
			'xlsx' => __( 'Excel spreadsheet', 'softicon-document-viewer' ),
			'xls'  => __( 'Excel spreadsheet', 'softicon-document-viewer' ),
			'csv'  => __( 'CSV file', 'softicon-document-viewer' ),
			'pptx' => __( 'PowerPoint presentation', 'softicon-document-viewer' ),
		);
		return isset( $labels[ $ext ] ) ? $labels[ $ext ] : '';
	}

	// hex, rgb(a), hsl(a) or a preset var(), nothing else
	public static function color( $value ) {
		$value = is_string( $value ) ? trim( $value ) : '';
		if ( preg_match( '/^(#[0-9a-f]{3,8}|(rgb|hsl)a?\([0-9.,%\s\/]+\)|var\(--[a-z0-9-]+\))$/i', $value ) ) {
			return $value;
		}
		return '';
	}

	// a number with px, vh, em or rem; '' is Auto
	public static function height( $attributes ) {
		$value = isset( $attributes['maxHeight'] ) && is_string( $attributes['maxHeight'] ) ? trim( $attributes['maxHeight'] ) : '';
		return preg_match( '/^\d{1,4}(\.\d{1,2})?(px|vh|em|rem)$/', $value ) && (float) $value > 0 ? $value : '';
	}

	// css variables, so the stylesheet keeps the fallbacks
	public static function style( $attributes ) {
		$style = '';
		foreach ( array(
			'bgColor'      => '--aldv-bg',
			'borderColor'  => '--aldv-border',
			'toolbarBg'    => '--aldv-toolbar-bg',
			'toolbarColor' => '--aldv-toolbar-color',
			'headBg'       => '--aldv-head-bg',
			'headColor'    => '--aldv-head-color',
		) as $attr => $var ) {
			$color = self::color( isset( $attributes[ $attr ] ) ? $attributes[ $attr ] : '' );
			if ( $color ) {
				$style .= $var . ':' . $color . ';';
			}
		}
		$height = self::height( $attributes );
		if ( $height ) {
			$style .= '--aldv-height:' . $height . ';';
		}
		return $style;
	}

	// settings read by view.js
	public static function config( $attributes, $file ) {
		$config = array(
			'viewer' => $file['viewer'],
			'ext'    => $file['ext'],
			'url'    => $file['url'],
			'name'   => $file['name'],
			'fixed'  => '' !== self::height( $attributes ),
		);
		foreach ( array( 'download', 'fullscreen', 'zoom', 'search' ) as $key ) {
			$attr           = 'show' . ucfirst( $key );
			$config[ $key ] = ! isset( $attributes[ $attr ] ) || (bool) $attributes[ $attr ];
		}
		if ( 'sheet' === $file['viewer'] ) {
			$config['header'] = ! isset( $attributes['headerRow'] ) || (bool) $attributes['headerRow'];
			// only compared with sheet names, never printed; kses saves & as &amp; without unfiltered_html
			$sheet           = isset( $attributes['firstSheet'] ) ? wp_check_invalid_utf8( (string) $attributes['firstSheet'] ) : '';
			$config['sheet'] = mb_substr( wp_specialchars_decode( $sheet, ENT_QUOTES ), 0, 31 );
			// Cells to show (A1:F20), read by src/viewer/range.js
			$range = isset( $attributes['cellRange'] ) ? (string) $attributes['cellRange'] : '';
			if ( preg_match( '/^[A-Za-z0-9$: ]{3,30}\z/', $range ) ) {
				$config['range'] = $range;
			}
		}
		// from 1.7.0, off in blocks saved before (block.json), on in new blocks (Edit.js): an old page keeps its toolbar
		if ( in_array( $file['viewer'], array( 'pdf', 'docx' ), true ) ) {
			$config['contents'] = ! empty( $attributes['showContents'] );
		}
		if ( 'pptx' !== $file['viewer'] ) {
			$config['print'] = ! empty( $attributes['showPrint'] );
		}
		if ( in_array( $file['viewer'], array( 'pdf', 'pptx' ), true ) ) {
			$config['pagelink'] = ! empty( $attributes['showPageLink'] );
			// Open at page: the viewer scrolls its own box there (a fixed height or a lightbox)
			$start = isset( $attributes['startPage'] ) ? absint( $attributes['startPage'] ) : 1;
			if ( $start > 1 ) {
				$config['start'] = min( $start, 2000 );
			}
		}
		if ( ! empty( $attributes['lightbox'] ) ) {
			$config['lightbox'] = true;
			$config['button']   = mb_substr( wp_specialchars_decode( wp_strip_all_tags( (string) ( $attributes['buttonText'] ?? '' ) ), ENT_QUOTES ), 0, 60 );
		}
		return apply_filters( 'aldv_config', $config, $attributes );
	}
}
