interface Props {
  notionUrl: string | null
}

export default function SuccessScreen({ notionUrl }: Props) {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
      <div className="bg-white rounded-2xl shadow-lg w-full max-w-xl p-8 text-center">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-8 h-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>

        <h2 className="text-2xl font-bold text-gray-900 mb-2">Request submitted!</h2>
        <p className="text-gray-500 mb-8 leading-relaxed">
          Your research request has been added to the UXR Roadmap and the team has been notified.
        </p>

        {notionUrl && (
          <a
            href={notionUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full bg-indigo-600 text-white py-3.5 rounded-xl font-semibold hover:bg-indigo-700 transition-colors mb-4"
          >
            View ticket in Notion →
          </a>
        )}

        <button
          onClick={() => window.location.reload()}
          className="text-sm text-gray-400 hover:text-gray-600 transition-colors"
        >
          Submit another request
        </button>
      </div>
    </div>
  )
}
