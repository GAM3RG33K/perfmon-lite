// perfmon Cloudflare Worker
// Routes for get.perfmon.qzz.io — script redirects (install, update, uninstall)
// Landing page is served via GitHub Pages at perfmon.qzz.io

// Default values (can be overridden via Cloudflare Worker env vars)
const DEFAULT_OWNER = "GAM3RG33K";
const DEFAULT_REPO = "perfmon-lite";
const DEFAULT_BRANCH = "main";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    const owner = env.PERFMON_REPO_OWNER || DEFAULT_OWNER;
    const repo = env.PERFMON_REPO_NAME || DEFAULT_REPO;
    const branch = env.PERFMON_SCRIPTS_BRANCH || DEFAULT_BRANCH;
    const baseRaw = `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/scripts`;

    if (path === "/" || path === "") {
      return Response.redirect(`${baseRaw}/install.sh`, 302);
    }
    if (path === "/windows") {
      return Response.redirect(`${baseRaw}/install.ps1`, 302);
    }
    if (path === "/update") {
      return Response.redirect(`${baseRaw}/update.sh`, 302);
    }
    if (path === "/update/windows") {
      return Response.redirect(`${baseRaw}/update.ps1`, 302);
    }
    if (path === "/uninstall") {
      return Response.redirect(`${baseRaw}/uninstall.sh`, 302);
    }
    if (path === "/uninstall/windows") {
      return Response.redirect(`${baseRaw}/uninstall.ps1`, 302);
    }
    return new Response("Not found", { status: 404 });
  }
};
