"use client"

import { useParams } from "next/navigation"
import RequireAuth from "../../../components/auth/RequireAuth"
import ProjectView from "./ProjectView"

export default function ProjectPage() {
  const params = useParams<{ id: string }>()
  const id = Number(params.id)
  return <RequireAuth>{() => <ProjectView id={id} />}</RequireAuth>
}
