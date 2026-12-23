"use client"

import { useEffect, useState } from "react"
import { putBack, type Entry } from "@/lib/vault"

interface Message {
  text: string
  /** What was just taken out, if it can be put back */
  removed?: Entry
}

let announce: (message: Message) => void = () => {}
export const showToast = (text: string, removed?: Entry) => announce({ text, removed })

export function Toast() {
  const [message, setMessage] = useState<Message | null>(null)

  useEffect(() => {
    announce = setMessage
    return () => {
      announce = () => {}
    }
  }, [])

  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(null), message.removed ? 6000 : 2800)
    return () => clearTimeout(timer)
  }, [message])

  return (
    <div className="toast-region" role="status">
      {message && (
        <div className="toast">
          <span className="toast__text">{message.text}</span>
          {message.removed && (
            <button
              type="button"
              onClick={() => {
                putBack(message.removed!)
                setMessage(null)
              }}
            >
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  )
}
