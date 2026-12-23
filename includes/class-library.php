<?php
namespace ALDV_Document_Viewer;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

// The Document Library block (src/library) and [softicon_document_library]: the published documents of
// Document Viewer → All Documents and chosen Media Library files as a list or grid, with a search box, a file type
// menu and a sort menu. Each entry is the Document Viewer block itself in its lightbox, so a click opens the file in
// the same viewer, with the document's own settings. The list is drawn here; without JavaScript the form reloads the
// page with the choices (aldv_q, aldv_type, aldv_sort), with it src/library/view.js filters at once. An add-on adds
// its own menus and settings through the aldv_library_* filters (SoftIcon Document Viewer Pro: categories).
class Library {

	const NAME    = 'softicon/document-library';
	const TAG     = 'softicon_document_library';
	const MAX     = 500;
	const SORTS   = array( 'date', 'date-asc', 'title', 'title-desc' );
	const LAYOUTS = array( 'grid', 'list' );

	public function __construct() {
		add_action( 'init', array( $this, 'register' ) );
		add_shortcode( self::TAG, array( $this, 'shortcode' ) );
	}

	public function register() {
		// SoftIcon Document Viewer Pro registers the same block from its own folder, with its settings added
		register_block_type( apply_filters( 'aldv_library_block', ALDV_PLUGIN_PATH . 'build/library' ) );
		// the list's script runs after the viewer has put its buttons in the cards
		$scripts = wp_scripts();
		$handle  = generate_block_asset_handle( self::NAME, 'viewScript' );
		$viewer  = generate_block_asset_handle( Block::NAME, 'viewScript' );
		if ( isset( $scripts->registered[ $handle ], $scripts->registered[ $viewer ] ) ) {
			$scripts->registered[ $handle ]->deps[] = $viewer;
		}
		// in the editor after the viewer block's script, whose window.aldvEditor the Pro notes read (Block::editor_info())
		$editor = generate_block_asset_handle( self::NAME, 'editorScript' );
		$block  = generate_block_asset_handle( Block::NAME, 'editorScript' );
		if ( isset( $scripts->registered[ $editor ], $scripts->registered[ $block ] ) ) {
			$scripts->registered[ $editor ]->deps[] = $block;
		}
		wp_set_script_translations( $handle, 'softicon-document-viewer', ALDV_PLUGIN_PATH . 'languages' );
		wp_set_script_translations( $editor, 'softicon-document-viewer', ALDV_PLUGIN_PATH . 'languages' );
	}

	public static function ids( $value ) {
		if ( is_string( $value ) ) {
			$value = explode( ',', $value );
		}
		return is_array( $value ) ? array_values( array_unique( array_filter( array_map( 'absint', array_filter( $value, 'is_scalar' ) ) ) ) ) : array();
	}

	// the block's settings, checked
	private static function settings( $attributes ) {
		$get    = function ( $key, $fallback ) use ( $attributes ) {
			return isset( $attributes[ $key ] ) ? $attributes[ $key ] : $fallback;
		};
		$sort   = $get( 'sort', 'date' );
		$layout = $get( 'layout', 'grid' );
		return apply_filters(
			'aldv_library_settings',
			array(
				'documents' => (bool) $get( 'documents', true ),
				'files'     => array_slice( self::ids( $get( 'files', array() ) ), 0, self::MAX ),
				'layout'    => in_array( $layout, self::LAYOUTS, true ) ? $layout : 'grid',
				'columns'   => min( 4, max( 1, absint( $get( 'columns', 3 ) ) ) ),
				'sort'      => in_array( $sort, self::SORTS, true ) ? $sort : 'date',
				'search'    => (bool) $get( 'showSearch', true ),
				'types'     => (bool) $get( 'showType', true ),
				'sorting'   => (bool) $get( 'showSort', true ),
				'meta'      => (bool) $get( 'showMeta', true ),
				'download'  => (bool) $get( 'showDownload', true ),
				'limit'     => min( self::MAX, max( 1, absint( $get( 'limit', 50 ) ) ) ),
				'button'    => mb_substr( wp_specialchars_decode( wp_strip_all_tags( (string) $get( 'buttonText', '' ) ), ENT_QUOTES ), 0, 60 ),
			),
			$attributes
		);
	}

	// the file types a visitor picks from, by viewer
	public static function type_labels() {
		return array(
			'pdf'   => __( 'PDF', 'softicon-document-viewer' ),
			'docx'  => __( 'Word', 'softicon-document-viewer' ),
			'sheet' => __( 'Excel and CSV', 'softicon-document-viewer' ),
			'pptx'  => __( 'PowerPoint', 'softicon-document-viewer' ),
		);
	}

	// the Document Viewer block of a document, drawn as part of the document's own post (like the shortcode, so
	// Block::may_use() checks that post's author and an add-on's protection is signed for it)
	private static function document( $doc, $settings ) {
		$found = null;
		foreach ( parse_blocks( $doc->post_content ) as $block ) {
			if ( Block::NAME === $block['blockName'] ) {
				$found = $block;
				break;
			}
		}
		if ( ! $found ) {
			return null;
		}
		// a document only some people may see (Who can see, SoftIcon Document Viewer Pro) is left out of the list for
		// everyone else, title and all; without Pro nobody can be let in, so it is left out. A document with a password
		// stays: anyone may know it is there, and it asks for the password when it opens
		$attrs = is_array( $found['attrs'] ) ? $found['attrs'] : array();
		if ( ! apply_filters( 'aldv_library_visible', empty( $attrs['accessWho'] ) || 'all' === $attrs['accessWho'], $attrs, $doc ) ) {
			return null;
		}
		$title          = trim( wp_strip_all_tags( get_the_title( $doc ) ) );
		$found['attrs'] = array_merge(
			is_array( $found['attrs'] ) ? $found['attrs'] : array(),
			array_filter(
				array(
					'lightbox'   => true,
					'buttonText' => $settings['button'],
					'fileName'   => $title,
				),
				function ( $value ) {
					return '' !== $value;
				}
			)
		);
		global $post;
		$page = $post;
		$post = $doc; // phpcs:ignore WordPress.WP.GlobalVariablesOverride.Prohibited -- put back below
		$file = Block::file( $found['attrs'] );
		$html = render_block( $found );
		$post = $page; // phpcs:ignore WordPress.WP.GlobalVariablesOverride.Prohibited -- the page's own post again
		return array(
			'html' => $html,
			'type' => $file ? $file['viewer'] : '',
		);
	}

	// a Media Library file as a Document Viewer block of this page: only by its id, so Block::may_use() decides
	private static function media( $id, $settings ) {
		$attrs = array(
			'fileId'       => $id,
			'fileName'     => trim( wp_strip_all_tags( get_the_title( $id ) ) ),
			'lightbox'     => true,
			'buttonText'   => $settings['button'],
			'showDownload' => $settings['download'],
		);
		$file  = Block::file( $attrs );
		return array(
			'html' => render_block(
				array(
					'blockName'    => Block::NAME,
					'attrs'        => $attrs,
					'innerBlocks'  => array(),
					'innerHTML'    => '',
					'innerContent' => array(),
				)
			),
			'type' => $file ? $file['viewer'] : '',
		);
	}

	// the entries: title, date, the values of each menu (filters) and the viewer's HTML
	private static function items( $settings ) {
		$items = array();
		if ( $settings['documents'] ) {
			$args = apply_filters(
				'aldv_library_query',
				array(
					'post_type'           => Shortcode::TYPE,
					'post_status'         => 'publish',
					'has_password'        => false,
					'posts_per_page'      => $settings['limit'],
					'orderby'             => 'date',
					'order'               => 'DESC',
					'no_found_rows'       => true,
					'ignore_sticky_posts' => true,
				),
				$settings
			);
			foreach ( get_posts( $args ) as $doc ) {
				$drawn = self::document( $doc, $settings );
				if ( ! $drawn || '' === trim( $drawn['html'] ) ) {
					continue;
				}
				$items[] = apply_filters(
					'aldv_library_item',
					array(
						'title'   => trim( wp_strip_all_tags( get_the_title( $doc ) ) ),
						'date'    => (int) get_post_time( 'U', true, $doc ),
						'filters' => array( 'type' => array( $drawn['type'] ) ),
						'meta'    => array(),
						'html'    => $drawn['html'],
					),
					$doc,
					$settings
				);
			}
		}
		foreach ( $settings['files'] as $id ) {
			if ( count( $items ) >= self::MAX || 'attachment' !== get_post_type( $id ) ) {
				continue;
			}
			$drawn = self::media( $id, $settings );
			if ( '' !== trim( $drawn['html'] ) ) {
				$items[] = array(
					'title'   => trim( wp_strip_all_tags( get_the_title( $id ) ) ),
					'date'    => (int) get_post_time( 'U', true, $id ),
					'filters' => array( 'type' => array( $drawn['type'] ) ),
					'meta'    => array(),
					'html'    => $drawn['html'],
				);
			}
		}
		return $items;
	}

	private static function sort( &$items, $sort ) {
		usort(
			$items,
			function ( $a, $b ) use ( $sort ) {
				switch ( $sort ) {
					case 'title':
						return strnatcasecmp( $a['title'], $b['title'] );
					case 'title-desc':
						return strnatcasecmp( $b['title'], $a['title'] );
					case 'date-asc':
						return $a['date'] - $b['date'];
					default:
						return $b['date'] - $a['date'];
				}
			}
		);
	}

	public static function sort_labels() {
		return array(
			'date'       => __( 'Newest first', 'softicon-document-viewer' ),
			'date-asc'   => __( 'Oldest first', 'softicon-document-viewer' ),
			'title'      => __( 'Title, A to Z', 'softicon-document-viewer' ),
			'title-desc' => __( 'Title, Z to A', 'softicon-document-viewer' ),
		);
	}

	// the menus above the list: key => label, the "all" choice and the values the listed entries have. The file type
	// menu shows when the list has more than one type; an add-on adds its own (aldv_library_menus)
	private static function menus( $items, $settings ) {
		$menus = array();
		if ( $settings['types'] ) {
			$used = array();
			foreach ( $items as $item ) {
				foreach ( isset( $item['filters']['type'] ) ? (array) $item['filters']['type'] : array() as $type ) {
					$used[ $type ] = true;
				}
			}
			$types = array_intersect_key( self::type_labels(), $used );
			if ( count( $types ) > 1 ) {
				$menus['type'] = array(
					'label'   => __( 'File type', 'softicon-document-viewer' ),
					'all'     => __( 'All file types', 'softicon-document-viewer' ),
					'options' => $types,
				);
			}
		}
		$menus = (array) apply_filters( 'aldv_library_menus', $menus, $items, $settings );
		// a key is part of a form field's name and a data attribute: letters only
		return array_filter(
			$menus,
			function ( $menu, $key ) {
				return preg_match( '/^[a-z]{1,20}$/', (string) $key ) && ! empty( $menu['options'] );
			},
			ARRAY_FILTER_USE_BOTH
		);
	}

	// the choices of the form, for this library only (the n-th on the page), when the page was loaded with them
	private static function request( $number, $settings, $menus ) {
		// phpcs:disable WordPress.Security.NonceVerification.Recommended -- a public search form, nothing is changed
		$mine = isset( $_GET['aldv_lib'] ) && absint( $_GET['aldv_lib'] ) === $number;
		$sort = $mine && isset( $_GET['aldv_sort'] ) ? sanitize_key( wp_unslash( $_GET['aldv_sort'] ) ) : '';
		$out  = array(
			'q'     => $mine && isset( $_GET['aldv_q'] ) && is_string( $_GET['aldv_q'] ) ? mb_substr( sanitize_text_field( wp_unslash( $_GET['aldv_q'] ) ), 0, 100 ) : '',
			'sort'  => in_array( $sort, self::SORTS, true ) ? $sort : $settings['sort'],
			'menus' => array(),
		);
		foreach ( $menus as $key => $menu ) {
			$value                  = $mine && isset( $_GET[ 'aldv_' . $key ] ) && is_string( $_GET[ 'aldv_' . $key ] ) ? sanitize_key( wp_unslash( $_GET[ 'aldv_' . $key ] ) ) : '';
			$out['menus'][ $key ] = isset( $menu['options'][ $value ] ) ? (string) $value : '';
		}
		// phpcs:enable WordPress.Security.NonceVerification.Recommended
		return $out;
	}

	private static function lower( $text ) {
		return function_exists( 'mb_strtolower' ) ? mb_strtolower( $text ) : strtolower( $text );
	}

	public static function render( $attributes ) {
		static $number = 0;
		++$number;
		$settings = self::settings( $attributes );
		$items    = self::items( $settings );
		$menus    = self::menus( $items, $settings );
		$request  = self::request( $number, $settings, $menus );
		self::sort( $items, $request['sort'] );

		$id      = 'aldv-lib-' . $number;
		$wrapper = get_block_wrapper_attributes(
			array(
				'class' => 'aldv_library aldv_lib_' . $settings['layout'],
				'style' => '--aldv-lib-cols:' . $settings['columns'] . ';',
			)
		);

		if ( ! $items ) {
			return '<div ' . $wrapper . '><p class="aldv_lib_empty">' . esc_html__( 'No documents yet.', 'softicon-document-viewer' ) . '</p></div>';
		}

		$query = self::lower( $request['q'] );
		$shown = 0;
		$list  = '';
		foreach ( $items as $item ) {
			$match = '' === $query || false !== strpos( self::lower( $item['title'] ), $query );
			$data  = '';
			foreach ( $menus as $key => $menu ) {
				$values = isset( $item['filters'][ $key ] ) ? array_map( 'strval', (array) $item['filters'][ $key ] ) : array();
				$match  = $match && ( '' === $request['menus'][ $key ] || in_array( $request['menus'][ $key ], $values, true ) );
				$data  .= sprintf( ' data-%1$s="%2$s"', $key, esc_attr( ' ' . implode( ' ', $values ) . ' ' ) );
			}
			$shown += $match ? 1 : 0;
			// the add-on's details (escaped where they are made), then the date
			$meta = array();
			if ( $settings['meta'] ) {
				$meta = (array) $item['meta'];
				if ( $item['date'] ) {
					$meta[] = '<time datetime="' . esc_attr( gmdate( 'c', $item['date'] ) ) . '">' . esc_html( wp_date( get_option( 'date_format' ), $item['date'] ) ) . '</time>';
				}
			}
			$list .= sprintf(
				'<li class="aldv_lib_item" data-title="%1$s" data-date="%2$d"%3$s%4$s>%5$s%6$s</li>',
				esc_attr( self::lower( $item['title'] ) ),
				$item['date'],
				$data,
				$match ? '' : ' hidden',
				$item['html'],
				$meta ? '<p class="aldv_lib_meta">' . implode( ' <span aria-hidden="true">·</span> ', $meta ) . '</p>' : ''
			);
		}

		ob_start();
		?>
		<div <?php echo $wrapper; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- get_block_wrapper_attributes() escapes ?>>
			<?php if ( $settings['search'] || $menus || $settings['sorting'] ) : ?>
				<form class="aldv_lib_tools" method="get" role="search" aria-label="<?php esc_attr_e( 'Find a document', 'softicon-document-viewer' ); ?>">
					<input type="hidden" name="aldv_lib" value="<?php echo esc_attr( $number ); ?>">
					<?php if ( $settings['search'] ) : ?>
						<p class="aldv_lib_field aldv_lib_search">
							<label for="<?php echo esc_attr( $id ); ?>-q"><?php esc_html_e( 'Search', 'softicon-document-viewer' ); ?></label>
							<input type="search" id="<?php echo esc_attr( $id ); ?>-q" name="aldv_q" value="<?php echo esc_attr( $request['q'] ); ?>" placeholder="<?php esc_attr_e( 'Search documents', 'softicon-document-viewer' ); ?>" autocomplete="off">
						</p>
					<?php endif; ?>
					<?php foreach ( $menus as $key => $menu ) : ?>
						<p class="aldv_lib_field">
							<label for="<?php echo esc_attr( $id . '-' . $key ); ?>"><?php echo esc_html( $menu['label'] ); ?></label>
							<select id="<?php echo esc_attr( $id . '-' . $key ); ?>" name="<?php echo esc_attr( 'aldv_' . $key ); ?>" data-key="<?php echo esc_attr( $key ); ?>">
								<option value=""><?php echo esc_html( $menu['all'] ); ?></option>
								<?php foreach ( $menu['options'] as $value => $label ) : ?>
									<option value="<?php echo esc_attr( $value ); ?>" <?php selected( $request['menus'][ $key ], (string) $value ); ?>><?php echo esc_html( $label ); ?></option>
								<?php endforeach; ?>
							</select>
						</p>
					<?php endforeach; ?>
					<?php if ( $settings['sorting'] ) : ?>
						<p class="aldv_lib_field">
							<label for="<?php echo esc_attr( $id ); ?>-sort"><?php esc_html_e( 'Sort by', 'softicon-document-viewer' ); ?></label>
							<select id="<?php echo esc_attr( $id ); ?>-sort" name="aldv_sort">
								<?php foreach ( self::sort_labels() as $value => $label ) : ?>
									<option value="<?php echo esc_attr( $value ); ?>" <?php selected( $request['sort'], $value ); ?>><?php echo esc_html( $label ); ?></option>
								<?php endforeach; ?>
							</select>
						</p>
					<?php endif; ?>
					<?php // with JavaScript the list changes as the visitor types or picks, and this button goes ?>
					<p class="aldv_lib_field aldv_lib_go"><button type="submit" class="wp-element-button"><?php esc_html_e( 'Show', 'softicon-document-viewer' ); ?></button></p>
				</form>
			<?php endif; ?>
			<p class="aldv_lib_count" role="status" data-total="<?php echo esc_attr( count( $items ) ); ?>">
				<?php
				echo esc_html(
					count( $items ) === $shown
						/* translators: %s: how many documents the library lists */
						? sprintf( _n( '%s document', '%s documents', $shown, 'softicon-document-viewer' ), number_format_i18n( $shown ) )
						/* translators: 1: how many documents match, 2: how many the library lists */
						: sprintf( _n( '%1$s of %2$s document', '%1$s of %2$s documents', count( $items ), 'softicon-document-viewer' ), number_format_i18n( $shown ), number_format_i18n( count( $items ) ) )
				);
				?>
			</p>
			<ul class="aldv_lib_items" role="list">
				<?php echo $list; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- escaped above; each viewer is render_block() output ?>
			</ul>
			<p class="aldv_lib_none"<?php echo $shown ? ' hidden' : ''; ?>><?php esc_html_e( 'No documents match. Try other words or another choice.', 'softicon-document-viewer' ); ?></p>
		</div>
		<?php
		return ob_get_clean();
	}

	// [softicon_document_library files="12,34" layout="list" columns="2" sort="title" search="no" type_menu="no"
	// sort_menu="no" meta="no" documents="no" download="no" limit="20" button="Read"]
	public function shortcode( $atts ) {
		$atts  = is_array( $atts ) ? $atts : array();
		$no    = function ( $key ) use ( $atts ) {
			return isset( $atts[ $key ] ) && in_array( strtolower( trim( (string) $atts[ $key ] ) ), array( '0', 'no', 'false', 'off' ), true );
		};
		$attrs = array(
			'documents'    => ! $no( 'documents' ),
			'showSearch'   => ! $no( 'search' ),
			'showType'     => ! $no( 'type_menu' ),
			'showSort'     => ! $no( 'sort_menu' ),
			'showMeta'     => ! $no( 'meta' ),
			'showDownload' => ! $no( 'download' ),
		);
		if ( ! empty( $atts['files'] ) ) {
			$attrs['files'] = self::ids( (string) $atts['files'] );
		}
		foreach ( array(
			'layout'  => 'layout',
			'columns' => 'columns',
			'sort'    => 'sort',
			'limit'   => 'limit',
			'button'  => 'buttonText',
		) as $key => $attr ) {
			if ( isset( $atts[ $key ] ) ) {
				$attrs[ $attr ] = in_array( $attr, array( 'columns', 'limit' ), true ) ? absint( $atts[ $key ] ) : sanitize_text_field( (string) $atts[ $key ] );
			}
		}
		return render_block(
			array(
				'blockName'    => self::NAME,
				'attrs'        => apply_filters( 'aldv_library_shortcode', $attrs, $atts ),
				'innerBlocks'  => array(),
				'innerHTML'    => '',
				'innerContent' => array(),
			)
		);
	}
}
