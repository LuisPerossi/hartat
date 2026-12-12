import { useEffect, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import type { Event } from "@hartat/types/events"
import LoadingSpinner from "@/components/LoadingSpinner"
import EventEditor from "../features/event-manager/components/EventEditor"
import { fetchEventById } from "../features/event-manager/utils/events"

function EventEditorPage() {
    const { id } = useParams<{ id: string }>()
    const navigate = useNavigate()
    const [isLoading, setIsLoading] = useState(false)
    const [event, setEvent] = useState<Event | null>(null)

    const isEditing = Boolean(id)

    useEffect(() => {
        if (!id) return

        const eventId = Number(id)
        if (isNaN(eventId)) {
            window.alert("ID de evento inválido")
            navigate("/events")
            return
        }

        let cancelled = false
        const loadEvent = async () => {
            setIsLoading(true)
            try {
                const data = await fetchEventById(eventId)
                if (!cancelled) {
                    setEvent(data)
                }
            } catch (err: unknown) {
                if (cancelled) return
                console.error(err)
                const message = err instanceof Error ? err.message : "Erro ao carregar evento"
                window.alert(message)
                navigate("/events")
            } finally {
                if (!cancelled) {
                    setIsLoading(false)
                }
            }
        }

        loadEvent()

        return () => {
            cancelled = true
        }
    }, [id, navigate])

    const activeEvent = isEditing && event?.id === Number(id) ? event : null

    if (isLoading) {
        return <LoadingSpinner />
    }

    if (isEditing && !activeEvent) {
        return null
    }

    return (
        <EventEditor
            key={activeEvent?.id ?? "new"}
            initialEvent={activeEvent}
            isEditing={isEditing}
        />
    )
}

export default EventEditorPage
