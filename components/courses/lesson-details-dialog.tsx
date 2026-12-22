'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { X } from 'lucide-react'

type LessonDetailsDialogProps = {
  courseTitle: string
  subjectName: string
  courseDescription: string | null
  title: string
  summary: string | null
  content: string | null
  videoId: string | null
}

export function LessonDetailsDialog({
  courseTitle,
  subjectName,
  courseDescription,
  title,
  summary,
  content,
  videoId,
}: LessonDetailsDialogProps) {
  const [isOpen, setIsOpen] = useState(false)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (isOpen && !dialog.open) dialog.showModal()
    if (!isOpen && dialog.open) dialog.close()
  }, [isOpen])

  return (
    <>
      <button className="lesson-trigger" onClick={() => setIsOpen(true)} type="button">
        <span className="lesson-trigger-title">{title}</span>
        {summary && <span className="lesson-summary">{summary}</span>}
      </button>
      <dialog
        aria-labelledby={titleId}
        className="lesson-dialog"
        onClose={() => setIsOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close()
        }}
        ref={dialogRef}
      >
        {isOpen && (
          <div className="lesson-dialog-content">
            <header className="lesson-dialog-header">
              <div>
                <div className="eyebrow">{subjectName} · {courseTitle}</div>
                <h2 id={titleId}>{title}</h2>
                {summary && <p className="lesson-dialog-summary">{summary}</p>}
              </div>
              <button
                aria-label="Close lesson details"
                className="icon-button lesson-dialog-close"
                onClick={() => dialogRef.current?.close()}
                type="button"
              >
                <X aria-hidden="true" size={18} />
              </button>
            </header>
            {courseDescription && <p className="lesson-course-description">{courseDescription}</p>}
            {videoId && (
              <div className="lesson-video">
                <iframe
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                  src={`https://www.youtube-nocookie.com/embed/${videoId}`}
                  title={`${title} video`}
                />
              </div>
            )}
            {content && <div className="lesson-notes">{content}</div>}
          </div>
        )}
      </dialog>
    </>
  )
}
