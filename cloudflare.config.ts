import { defineConfig } from 'cf/config'

export default defineConfig({
  worker: {
    name: 'jianye-resume',
    compatibilityDate: '2026-12-08',
    domains: ['resume.lookoutldz.top'],
  },
})
