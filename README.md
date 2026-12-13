# Blended Addressbar

Blended Addressbar is a Zen Browser mod that matches the top toolbar to the active page and lets you adjust the page frame, window tint, and loading indicator.

![Zen’s top toolbar blends into lavender on Wade and Leta, magenta on DEUX, and black on Hot Lunch](blended-addressbar-demo.png)

## Installation

1. Install [Sine](https://github.com/CosmoCreeper/Sine#installation) and restart Zen.
2. In Sine settings, install the mod from the repository `kkugot/blended-addressbar`.
3. Enable **Blended Addressbar** and open its settings in Sine.

## What you can change

- **Page colors** — The top toolbar follows the active page's color, with text and icons adjusted for contrast. Enable window tint and set its strength, or turn on periodic color checks for the selected page.
- **Page frame** — Adjust the corner radius, gaps, and shadow around pages. Split panes have square inner corners and a highlight around the active pane.
- **Loading indicator** — Choose a progress bar, URL bar glow, window-edge indicator, or Zen's native indicator. Set the color behavior, thickness, and opacity. URL bar glow is the default and can use a color shift.
- **Toolbar and bookmarks** — Hide the window controls or bookmarks divider. In Only Sidebar, show bookmarks on hover or keep them visible.
- **Split view** — Each pane has its own address bar. In Sidebar and Top Toolbar, the mod matches each row to its page color. See [Split view](#split-view).

Only Sidebar keeps Zen's native sidebar addressbar. The page frame, optional window tint, and loading indicators are available there too.

See the [preference reference](#preference-reference) for defaults and `about:config` keys.

## Screenshots

Captured in Zen on macOS with Blended Addressbar enabled.

### Loading indicators

Each indicator was captured while the same test page was loading.

![URL bar glow under the address, Progress bar across the top of the window, and Window edge above the page frame](docs/screenshots/loading-indicators.png)

### Window controls and frame

![macOS window controls shown and hidden, and the page frame with rounded spaced edges and square flush edges](docs/screenshots/window-settings.png)

### Only Sidebar

![Page-colored window tint and a rounded page frame in Zen’s Only Sidebar layout](docs/screenshots/only-sidebar.webp)

## Compatibility

The mod supports **Only Sidebar**, **Sidebar and Top Toolbar**, and **Collapsed Sidebar** layouts. Check the appearance after Zen updates because browser chrome selectors can change between releases.

Little Zen blends the toolbar and window controls with the page, keeps the native frame and loading indicator, and aligns the URL to the left. Drag the top strip or the idle addressbar to move the window.

### Split view

In Sidebar and Top Toolbar, each split pane has an address field with copy URL, site settings/extensions, and reload/stop controls. Click the field, or focus it with Tab and press Enter, to select the pane and open Zen's native editor. Cmd/Ctrl+L opens the editor for the selected pane. Hover over the field to see the full URL. Reload/stop acts on its own pane.

The shared toolbar and bookmarks row are hidden while these fields are active and return when leaving split view. Only Sidebar uses Zen’s built-in split toolbars in Zen 1.26b. The mod’s per-pane rows are hidden in fullscreen and excluded from Glance overlays. Reduced-motion settings disable the split focus transitions.

![Zen 1.26b on macOS with Django and Rust open side by side, each with its own address bar](docs/screenshots/split-view-zen-1.26b.png)

## Preference reference

These settings are available in Sine. The names below identify them in `about:config`.

### Page colors

- `uc.blended-addressbar.periodic-theme-probe.enabled`: recheck the selected, loaded page's rendered color every two seconds at rest and faster while scrolling. Checks pause when the window loses focus. Off by default.
- `uc.blended-addressbar.window-tint.enabled`: tint the browser window with active page colors while preserving Zen's existing icon and text colors. Off by default.
- `uc.blended-addressbar.window-tint.strength`: tint strength from `0` to `100` percent. Defaults to `25`.

Page colors are remembered in memory while browsing. A cached color from the same first path segment, or the most recently used color from the same origin, can appear until a fresh sample arrives. Colors are not saved across browser restarts.

### Browser frame

Corner shape follows Zen's `layout.css.corner-shape.enabled` setting and `--zen-squircle-value`. The mod controls the radius.

- `uc.blended-addressbar.frame-radius`: outer corner radius as a CSS length, such as `8px` or `0`. Defaults to `14px`.
- `uc.blended-addressbar.frame-radius.disabled`: remove browser frame rounding without changing the configured radius. Off by default.
- `uc.blended-addressbar.frame-gap`: spacing around pages, between split panes, and beside an open sidebar, as a CSS length. Defaults to `var(--zen-element-separation)`, following Zen's spacing.
- `uc.blended-addressbar.frame-padding.disabled`: remove frame padding and visible split/sidebar gaps. Resize handles retain a small invisible hit area.
- `uc.blended-addressbar.frame-shadow`: choose standard, minimal, or medium.

### Toolbar

- `uc.blended-addressbar.window-controls.hidden`: hide the close, minimize, and maximize buttons. Off by default.
- `uc.blended-addressbar.addressbar-bookmarks-separator.disabled`: hide the divider between the addressbar and bookmarks, or the bottom bookmarks divider in Only Sidebar.
- `uc.blended-addressbar.single-toolbar.bookmarks-always-visible`: keep bookmarks visible in Only Sidebar instead of revealing them on top-edge hover. Off by default.

### Loading indicator

- `uc.loadbar.mode`: choose Zen default, Progress bar, URL bar glow, or Window edge. The mod defaults to URL bar glow.
- `uc.loadbar.focus-color`: use the browser focus color for Progress bar, URL bar glow, and Window edge instead of the header foreground; enabled by default.
- `uc.loadbar.iridescent`: add a color shift to URL bar glow. Off by default. Reduced-motion settings disable the animation and progress transitions.
- `uc.loadbar.height`: loading bar thickness for all custom loadbar styles.
- `uc.loadbar.opacity`: loading bar body opacity and glow intensity for all custom loadbar styles.

Advanced options in `about:config`:

- `uc.loadbar.color` (string): fallback loading indicator color when no page or header color is available.
- `uc.loadbar.roundedcorner` (boolean): enable right-side rounded corners for Progress bar, URL bar glow, and Window edge.
- `uc.loadbar.shadow` (boolean): enable shadow for Progress bar and Window edge.

## Feedback

[Report a problem](https://github.com/kkugot/blended-addressbar/issues) with your Zen version, operating system, toolbar layout, and a screenshot. Include the page URL when the issue involves page colors.

## License

[MIT](https://github.com/kkugot/blended-addressbar/blob/main/LICENSE).

## Credits

The cover shows [Wade and Leta](https://wadeandleta.com/), [DEUX](https://www.eatdeux.com/products/birthday-cake), and [Hot Lunch](https://hotlunch.co/).

The sampler adapts ideas from [caezium/zen-page-tint](https://github.com/caezium/zen-page-tint), especially the `requestAnimationFrame` scheduling pattern, persistent content sampler, and bounded page-color cache.

The moving glow and per-pane address controls take design inspiration from [z1n-k/zia](https://github.com/z1n-k/zia). This implementation keeps Zen’s native editor and uses the mod’s own color and layout helpers.
