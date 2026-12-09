# Static Pages

Static pages let you add a normal page to the site using configuration only: an HTML file and an entry in
`config/gen3/staticPages.json`. No React code, no custom page file per page and no new image build are needed once the
app has the catch-all route described in [App setup](#app-setup). The page is shown inside the usual header and footer,
and its URL is whatever you configure.

Use static pages for content such as a data connections table, a help page, or a policy statement. If you need
interactive React components, add a regular page to the app instead.

## Configuration

Pages are listed in `config/gen3/staticPages.json`:

```json
{
  "pages": [
    {
      "path": "/DataConnections",
      "title": "Data Connections",
      "description": "Status of the data connections for this commons",
      "htmlFile": "staticPages/dataConnections.html"
    }
  ]
}
```

Each entry in `pages` has these properties:

- **path** (required): the URL the page is served at. It must start with `/` and cannot be `/` itself. Matching is
  case-sensitive and ignores a trailing slash and any query string, so `/DataConnections` also matches
  `/DataConnections/`. Paths must be unique. Do not reuse the path of a page that already exists in the app, because the
  existing page always wins.
- **title** (required): the page title shown in the browser tab.
- **description** (optional): the page's meta description. Defaults to the title.
- **htmlFile** or **html** (exactly one is required):
  - **htmlFile**: path to an `.html` file, relative to the config directory (`config/gen3/`). It must end in `.html`,
    must be relative and cannot contain `..`. Use this for anything longer than a few lines.
  - **html**: the HTML as a string inside the JSON. Quotes and newlines must be escaped, so this is only practical for
    very short content.
- **className** (optional): extra class names added to the element that wraps the page content.

An invalid `staticPages.json` (a missing field, a duplicate path, a bad `htmlFile`) is not served: the affected paths
return the 404 page and the reason is written to the server log. If the file does not exist, no static pages are
served.

## Writing the HTML

The file is a fragment, not a whole document: do not include `<html>`, `<head>` or `<body>`. The content is placed
inside the page layout in a wrapper element with the class `gen3-static-page`.

```html
<div class="data-connections">
  <style>
    .data-connections .good { background-color: #dcfce7; }
    .data-connections .pending { background-color: #fee2e2; }
  </style>
  <h1>Data Connections</h1>
  <table>
    <thead>
      <tr><th>Source</th><th>Status</th></tr>
    </thead>
    <tbody>
      <tr><td>Test 1</td><td class="good">Established</td></tr>
      <tr><td>Test 2</td><td class="pending">Pending</td></tr>
    </tbody>
  </table>
</div>
```

### Styling

Plain CSS styling only, stylign libraries will not be fiully loaded for this content. 

### What is removed

The HTML is sanitized on the server before it is sent to the browser, with [DOMPurify](https://github.com/cure53/DOMPurify).
The following are removed:

- `<script>` tags, inline event handlers (`onclick` and similar) and `javascript:` URLs
- `<iframe>`, `<object>`, `<embed>` and `<form>`
- the `srcdoc` attribute

Tables, headings, lists, images, links, `<details>`/`<summary>` and `<style>` blocks are kept. Because scripts are
removed, anything interactive must use plain HTML.

Links in the HTML are written as-is. If the app uses a [base path](./Changing%20the%20BasePath.md), links and image
paths in the HTML do not have the base path added automatically.

## Protecting a static page

Static pages are protected with the same rules as every other page, in `config/gen3/authz.json`. See
[Setting up authentication and authorization for pages](./ProtectingPages.md) for the full syntax. 



## Limitations

- HTML only: no scripts, forms or iframes, and no React components.
- The page content is trusted to be written by whoever can change the configuration. The sanitizer is a safety net,
  not a way to accept content from untrusted people.
