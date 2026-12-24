const icon = (path: string, className = "") => () => (
  <svg className={`svg ${className}`} viewBox="0 0 24 24" aria-hidden="true">
    <path d={path} />
  </svg>
)

export const ArrowIcon = icon("M4 12h15M13 6l6 6-6 6", "row__arrow")
export const PencilIcon = icon("M4 20l1-4L16 5l3 3L8 19zM14 7l3 3")
export const UpIcon = icon("M12 19V6M6 11l6-6 6 6")
export const DownIcon = icon("M12 5v13M6 13l6 6 6-6")
export const CloseIcon = icon("M6 6l12 12M18 6L6 18")
export const FolderIcon = icon("M3 7a2 2 0 0 1 2-2h4l2 2.500h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z")
export const FilesIcon = icon("M8 3h7l5 5v9H8zM15 3v5h5M4 7v14h11")
export const UndoIcon = icon("M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3")
