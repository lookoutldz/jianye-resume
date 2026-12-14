import { AlignLeft, BriefcaseBusiness, FileText, FolderKanban, GraduationCap, Wrench, type LucideIcon } from 'lucide-react'
import type { Section } from './model'

export const sectionIcons: Record<Section['kind'], LucideIcon> = {
  summary: AlignLeft,
  work: BriefcaseBusiness,
  project: FolderKanban,
  education: GraduationCap,
  skills: Wrench,
  custom: FileText,
}
