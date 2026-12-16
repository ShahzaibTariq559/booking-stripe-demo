export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-6 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between">
        <p>
          Built by{" "}
          <span className="font-medium text-slate-900">Shahzaib Tariq</span> —
          Full Stack / AI Engineer
        </p>
        <a
          href="https://www.linkedin.com/in/shahzaibtariq559/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-sky-700 underline-offset-2 hover:underline"
        >
          linkedin.com/in/shahzaibtariq559
        </a>
      </div>
    </footer>
  );
}
