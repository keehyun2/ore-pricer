import PropTypes from 'prop-types'

function OutputFileSelector({ selected, onSelect }) {
  const outputFiles = [
    { id: 'parsed', name: 'Parsed Results' },
    { id: 'npv.csv', name: 'npv.csv' },
    { id: 'flows.csv', name: 'flows.csv' },
    { id: 'curves.csv', name: 'curves.csv' },
  ]

  return (
    <div className="flex w-[180px] min-w-[180px] flex-col overflow-y-auto border-r border-gray-200 bg-white px-2 py-3">
      <label className="mb-2 text-[0.7rem] font-semibold uppercase tracking-wider text-gray-600">
        Output Files:
      </label>
      <div className="flex flex-col gap-2">
        {outputFiles.map((file) => (
          <button
            key={file.id}
            className={`cursor-pointer rounded border bg-white px-3 py-2 text-left text-xs transition-all ${
              selected === file.id
                ? 'border-blue-600 !bg-blue-600 font-medium !text-white'
                : 'border-gray-200 !text-gray-700 hover:border-blue-600 hover:bg-gray-50'
            }`}
            onClick={() => onSelect(file.id)}
          >
            {file.name}
          </button>
        ))}
      </div>
    </div>
  )
}

OutputFileSelector.propTypes = {
  selected: PropTypes.string.isRequired,
  onSelect: PropTypes.func.isRequired,
}

export default OutputFileSelector
