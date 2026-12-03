import {
  categoryOrder,
  demoDocHref,
  demoDocuments,
  demoZip,
  type DemoDocument,
} from '@/lib/demo-documents';

function DocsIn(category: DemoDocument['category']) {
  return demoDocuments.filter((d) => d.category === category);
}

export function DocumentsPack() {
  const totalPages = demoDocuments.reduce((n, d) => n + d.pages, 0);

  return (
    <div className="docPack">
      <p className="intro">
        The twelve WISE² business documents prepared for Uncle Steve and the uncles.
        Legal templates are working drafts and require review by a licensed attorney before execution.
        The financial forecast uses example inputs, not audited results. EIN, SOSID, and home street
        address are withheld and shown only as on-file placeholders.
      </p>
      <div className="actions" style={{ marginTop: 28 }}>
        <a className="primary" href={demoDocHref(demoZip.file)} download>
          Download All (ZIP) · {demoZip.count} PDFs · {demoZip.sizeLabel}
        </a>
        <span className="docMeta">{totalPages} pages across 12 documents.</span>
      </div>

      {categoryOrder.map((category) => {
        const docs = DocsIn(category);
        if (docs.length === 0) return null;
        return (
          <div key={category} className="docGroup">
            <h3>{category}</h3>
            <ul className="docList">
              {docs.map((d) => {
                const href = demoDocHref(d.file);
                return (
                  <li key={d.id} className="docRow">
                    <div>
                      <strong>
                        {d.id} · {d.title}
                      </strong>
                      <p>
                        {d.pages} {d.pages === 1 ? 'page' : 'pages'} · {d.sizeLabel}
                        {d.badge ? ` · ${d.badge}` : ''}
                      </p>
                    </div>
                    <div className="docLinks">
                      <a href={href} target="_blank" rel="noopener noreferrer">
                        View PDF
                      </a>
                      <a href={href} download>
                        Download
                      </a>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
