function MyReports({ reports, onBack, onLogout, onNewReport }) {

  const totalReports = reports.length;

  const resolvedReports = reports.filter(
    (report) => report.status === "Resolved"
  ).length;

  const activeReports = totalReports - resolvedReports;

  return (
    <div className="min-h-screen bg-kwift-cream">

      {/* Navigation Bar */}
      <header className="bg-white border-b border-kwift-border">
        <div className="max-w-7xl mx-auto px-6 py-5 flex justify-between items-center">

          <h1 className="text-3xl font-bold text-kwift-black">
            KWIFT<span className="text-kwift-yellow">.</span>
          </h1>

          <button
            onClick={onLogout}
            className="bg-kwift-black text-white px-5 py-2 rounded-lg"
          >
            Logout
          </button>

        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">

        {/* Back Button */}
        <button
          onClick={onBack}
          className="text-sm text-kwift-grey mb-6"
        >
          ← Infrastructure Report
        </button>

        <h2 className="text-3xl font-bold mb-6">
          My Reports
        </h2>

        {/* Report Statistics */}
        <section className="grid grid-cols-3 gap-3 mb-6">

          <div className="bg-white border border-kwift-border rounded-xl p-4 text-center">
            <p className="text-2xl font-bold">
              {totalReports}
            </p>
            <p className="text-sm text-kwift-grey">Total</p>
          </div>

          <div className="bg-white border border-kwift-border rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-amber-600">
              {activeReports}
            </p>
            <p className="text-sm text-kwift-grey">Active</p>
          </div>

          <div className="bg-white border border-kwift-border rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-green-700">
              {resolvedReports}
            </p>
            <p className="text-sm text-kwift-grey">Resolved</p>
          </div>

        </section>

        {/* Report List */}
        <section className="space-y-4">

          {reports.length === 0 ? (

            <div className="bg-white border border-kwift-border rounded-xl p-8 text-center">
              <p className="text-4xl mb-3">📋</p>

              <h3 className="font-bold">
                No reports yet
              </h3>

              <p className="text-sm text-kwift-grey mt-2">
                Your submitted reports will appear here.
              </p>
            </div>

          ) : (

            reports.map((report) => (

              <div
                key={report.id}
                className="bg-white border border-kwift-border rounded-xl p-5"
              >

                <div className="flex justify-between items-center gap-2 mb-3">

                  <p className="text-xs text-kwift-grey">
                    #{report.id}
                  </p>

                  <span className="bg-amber-100 text-amber-800 text-xs font-medium px-3 py-1 rounded-full">
                    {report.status}
                  </span>

                </div>

                <h3 className="text-lg font-bold">
                  {report.category}
                </h3>

                <p className="text-sm text-kwift-grey mt-2 break-words">
                  {report.description}
                </p>

                <p className="text-xs text-kwift-grey mt-4">
                  {report.date}
                </p>

              </div>

            ))

          )}

        </section>

        {/* New Report Button */}
        <button
          onClick={onNewReport}
          className="w-full bg-kwift-yellow font-bold rounded-lg p-3 mt-6"
        >
          + Submit New Report
        </button>

      </main>
    </div>
  );
}

export default MyReports;