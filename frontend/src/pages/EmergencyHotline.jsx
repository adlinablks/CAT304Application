
function EmergencyHotline() {
  return (
    <section className="bg-red-50 border border-red-200 rounded-xl p-5 mb-8">

      <div className="flex flex-wrap justify-between items-center gap-4">

        <div>
          <p className="text-xs font-bold text-kwift-red uppercase">
            Emergency Assistance
          </p>

          <h3 className="text-xl font-bold mt-2">
            Need Immediate Help?
          </h3>

          <p className="text-sm text-gray-700 mt-2">
            For life-threatening situations, flood rescue
            or medical emergencies, contact emergency services.
          </p>
        </div>

        <a
          href="tel:999"
          className="bg-kwift-red text-white px-6 py-3 rounded-lg font-bold text-lg"
        >
          📞 Call 999
        </a>

      </div>

      <p className="text-xs text-gray-600 mt-4">
        Available nationwide, 24 hours a day.
        For genuine emergencies only.
        KWIFT does not dispatch emergency responders.
      </p>

    </section>
  );
}

export default EmergencyHotline;
