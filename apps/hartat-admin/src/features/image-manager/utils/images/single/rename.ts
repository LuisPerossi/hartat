import { API_URL } from "@/config/env";
import type { MessageOnlyResponse } from "@hartat/types/shared";

interface RenameImageProps {
    id: number,
    name: string
}

export async function renameImage({ id, name }: RenameImageProps) {
    const res = await fetch(
        `${API_URL}/admin/images/id/${id}`, 
        {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name })
        }
    )
    
    if (res.ok === false) {
        let message = `Erro ao renomear imagem (${res.status})`
        try {
            const body = await res.json() as MessageOnlyResponse
            if (body?.message) message = body.message
        } catch {
            // ignore non-JSON error body
        }
        throw new Error(message)
    }
}