import { Link } from "react-router-dom";

const SECTION_STYLES =
  "border border-[#1A1A1A]/15 bg-white p-6 space-y-3 shadow-[0_2px_8px_rgba(0,0,0,0.04)]";

export function DocumentationPage() {
  return (
    <div className="min-h-screen bg-[#F4F4F4] text-[#1A1A1A]">
      <div className="mx-auto max-w-5xl px-6 py-8">
        <div className="mb-8 flex items-center justify-between border-b border-[#1A1A1A]/15 pb-4">
          <div>
            <p className="font-mono text-[11px] tracking-[0.16em] text-[#6B6B6B]">RAINUSE NEXUS</p>
            <h1 className="mt-2 text-2xl font-semibold">Application Documentation</h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-[#444]">
              Use this guide to navigate map exploration, filtering, building-level analysis, data freshness checks,
              and next workflow steps.
            </p>
          </div>
          <Link
            to="/"
            className="border border-[#1A1A1A] px-4 py-2 font-mono text-[11px] tracking-[0.1em] hover:bg-[#1A1A1A] hover:text-white transition-colors"
          >
            BACK TO DASHBOARD
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <section className={SECTION_STYLES}>
            <h2 className="font-mono text-xs tracking-[0.12em]">1) MAIN LAYOUT</h2>
            <ul className="space-y-2 text-sm leading-6 text-[#333]">
              <li>- Left sidebar controls filters, sync status, and building shortlist.</li>
              <li>- Main canvas shows all matched buildings on the map.</li>
              <li>- Right panel appears after selecting a building for deep metrics.</li>
            </ul>
          </section>

          <section className={SECTION_STYLES}>
            <h2 className="font-mono text-xs tracking-[0.12em]">2) FILTER & PRIORITIZE</h2>
            <ul className="space-y-2 text-sm leading-6 text-[#333]">
              <li>- Choose region and industry to narrow the candidate pool.</li>
              <li>- Enable roof area and cooling tower filters for high-potential sites.</li>
              <li>- Buildings are ranked by viability score, then confidence score.</li>
            </ul>
          </section>

          <section className={SECTION_STYLES}>
            <h2 className="font-mono text-xs tracking-[0.12em]">3) BUILDING DETAILS PANEL</h2>
            <ul className="space-y-2 text-sm leading-6 text-[#333]">
              <li>- Inspect viability, capture potential, ROI, and signal-level metrics.</li>
              <li>- Review data confidence and enrichment fields used in scoring.</li>
              <li>- Close panel to return to broad map-level exploration.</li>
            </ul>
          </section>

          <section className={SECTION_STYLES}>
            <h2 className="font-mono text-xs tracking-[0.12em]">4) DATA FRESHNESS</h2>
            <ul className="space-y-2 text-sm leading-6 text-[#333]">
              <li>- Use REFRESH in sidebar to pull newest building records.</li>
              <li>- “Last update” shows when cached data was last hydrated.</li>
              <li>- Errors shown in red indicate connectivity or pipeline issues.</li>
            </ul>
          </section>
        </div>

        <section className="mt-4 border border-[#1A1A1A]/15 bg-white p-6 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
          <h2 className="font-mono text-xs tracking-[0.12em]">END-TO-END WORKFLOW</h2>
          <ol className="mt-3 space-y-2 text-sm leading-6 text-[#333]">
            <li>1. Log in and verify map + shortlist are loaded.</li>
            <li>2. Filter by city/industry to identify high-value targets.</li>
            <li>3. Open top-ranked buildings and compare viability inputs.</li>
            <li>4. Refresh data before final decisions or exports.</li>
            <li>5. Use backend API endpoints for integration or scenario modeling.</li>
          </ol>
        </section>
      </div>
    </div>
  );
}
