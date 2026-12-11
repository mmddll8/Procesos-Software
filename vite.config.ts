import fs from 'node:fs/promises'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vitest/config'
import { getVisibleProfile } from './src/profileVisibility.js'

const usersFile = path.resolve(process.cwd(), 'public/DB/users.json')

interface UserRecord {
  id_user: string
  nombre: string
  email: string
  password: string
  profileVisibility?: 'public' | 'private'
  emailVerified?: boolean
  hasAllergies?: boolean
  allergies?: string
  hasDietaryPreferences?: boolean
  dietaryPreferences?: string
  salud?: unknown
  rutinas?: unknown
  eventos?: unknown
  comunidades?: unknown
  [key: string]: unknown
}

const DEMO_VERIFICATION_CODE = '1234'

const usersApi = (): Plugin => {
  return {
    name: 'users-json-api',
    configureServer(server) {
      const readBody = (req: import('node:http').IncomingMessage) =>
        new Promise<unknown>((resolve, reject) => {
          let content = ''
          req.on('data', (chunk: Buffer) => {
            content += chunk.toString()
            if (content.length > 16_384) {
              reject(new Error('La solicitud es demasiado grande.'))
              req.destroy()
            }
          })
          req.on('end', () => {
            try {
              resolve(JSON.parse(content))
            } catch {
              reject(new Error('El cuerpo de la solicitud no es JSON válido.'))
            }
          })
          req.on('error', reject)
        })

      const respond = (res: import('node:http').ServerResponse, status: number, body: unknown) => {
        res.statusCode = status
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify(body))
      }

      server.middlewares.use('/api/users', async (req, res, next) => {
        if (req.method !== 'POST') {
          next()
          return
        }

        try {
          const newUser = await readBody(req) as UserRecord
          if (!newUser || typeof newUser.email !== 'string' || typeof newUser.nombre !== 'string' || typeof newUser.password !== 'string') {
            respond(res, 400, { error: 'Faltan datos obligatorios para crear la cuenta.' })
            return
          }

          const users = JSON.parse(await fs.readFile(usersFile, 'utf8')) as UserRecord[]
          const normalizedEmail = newUser.email.trim().toLowerCase()
          if (users.some((user) => user.email.trim().toLowerCase() === normalizedEmail)) {
            respond(res, 409, { error: 'Ya existe una cuenta con ese correo.' })
            return
          }

          users.push(newUser)
          await fs.writeFile(usersFile, `${JSON.stringify(users, null, 2)}\n`)
          respond(res, 201, { success: true })
        } catch (error) {
          console.error('Error al registrar la cuenta de demostración:', error)
          respond(res, 500, { error: 'No se pudo guardar la cuenta.' })
        }
      })

      server.middlewares.use('/api/preferences', async (req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'PUT') {
          next()
          return
        }

        try {
          const userId = decodeURIComponent((req.url ?? '').split('?')[0].replace(/^\/+/, ''))
          if (!userId || userId.includes('/')) {
            respond(res, 400, { error: 'El identificador de usuario no es válido.' })
            return
          }

          const users = JSON.parse(await fs.readFile(usersFile, 'utf8')) as UserRecord[]
          const user = users.find((item) => item.id_user === userId)
          if (!user) {
            respond(res, 404, { error: 'No existe ninguna cuenta con ese identificador.' })
            return
          }

          if (req.method === 'GET') {
            respond(res, 200, {
              language: user.language === 'en' ? 'en' : 'es',
              unitSystem: user.unitSystem === 'imperial' ? 'imperial' : 'metric',
            })
            return
          }

          const body = await readBody(req) as { language?: unknown; unitSystem?: unknown }
          if (!body || (body.language !== 'es' && body.language !== 'en') ||
            (body.unitSystem !== 'metric' && body.unitSystem !== 'imperial')) {
            respond(res, 400, { error: 'El idioma o el sistema de unidades no es válido.' })
            return
          }

          user.language = body.language
          user.unitSystem = body.unitSystem
          await fs.writeFile(usersFile, `${JSON.stringify(users, null, 2)}\n`)
          respond(res, 200, { language: user.language, unitSystem: user.unitSystem })
        } catch (error) {
          console.error('Error al gestionar las preferencias:', error)
          respond(res, 500, { error: 'No se pudieron gestionar las preferencias.' })
        }
      })

      server.middlewares.use('/api/users/profile-visibility', async (req, res, next) => {
        if (req.method !== 'PATCH') {
          next()
          return
        }

        try {
          const body = await readBody(req) as { id_user?: unknown; profileVisibility?: unknown }
          if (!body || typeof body.id_user !== 'string' || !body.id_user.trim()) {
            respond(res, 400, { error: 'Falta el identificador del usuario.' })
            return
          }
          if (body.profileVisibility !== 'public' && body.profileVisibility !== 'private') {
            respond(res, 400, { error: 'La visibilidad debe ser pública o privada.' })
            return
          }

          const users = JSON.parse(await fs.readFile(usersFile, 'utf8')) as UserRecord[]
          const user = users.find((item) => item.id_user === body.id_user)
          if (!user) {
            respond(res, 404, { error: 'No existe ninguna cuenta con ese identificador.' })
            return
          }

          user.profileVisibility = body.profileVisibility
          await fs.writeFile(usersFile, `${JSON.stringify(users, null, 2)}\n`)
          respond(res, 200, { success: true, profileVisibility: body.profileVisibility })
        } catch (error) {
          console.error('Error al guardar la visibilidad del perfil:', error)
          respond(res, 500, { error: 'No se pudo guardar la visibilidad del perfil.' })
        }
      })

            server.middlewares.use('/api/users/password', async (req, res, next) => {
        if (req.method !== 'PATCH') {
          next()
          return
        }

        try {
          const body = await readBody(req) as {
            id_user?: unknown
            currentPassword?: unknown
            newPassword?: unknown
          }

          if (
            !body ||
            typeof body.id_user !== 'string' ||
            !body.id_user.trim() ||
            typeof body.currentPassword !== 'string' ||
            !body.currentPassword ||
            typeof body.newPassword !== 'string' ||
            !body.newPassword
          ) {
            respond(res, 400, { error: 'Faltan datos obligatorios para cambiar la contraseña.' })
            return
          }

          if (
            body.newPassword.length < 8 ||
            !/[A-Z]/.test(body.newPassword) ||
            !/[a-z]/.test(body.newPassword) ||
            !/\d/.test(body.newPassword)
          ) {
            respond(res, 400, { error: 'La nueva contraseña no cumple los requisitos de seguridad.' })
            return
          }

          if (body.newPassword === body.currentPassword) {
            respond(res, 400, { error: 'La nueva contraseña no puede ser igual a la actual.' })
            return
          }

          const users = JSON.parse(await fs.readFile(usersFile, 'utf8')) as UserRecord[]
          const user = users.find((item) => item.id_user === body.id_user)
          if (!user) {
            respond(res, 404, { error: 'No existe ninguna cuenta con ese identificador.' })
            return
          }

          if (user.password !== body.currentPassword) {
            respond(res, 401, { error: 'La contraseña actual no es correcta.' })
            return
          }

          user.password = body.newPassword
          await fs.writeFile(usersFile, `${JSON.stringify(users, null, 2)}\n`)
          respond(res, 200, { success: true })
        } catch (error) {
          console.error('Error al actualizar la contraseña:', error)
          respond(res, 500, { error: 'No se pudo actualizar la contraseña.' })
        }
      })


      server.middlewares.use('/api/users/profile', async (req, res, next) => {
        if (req.method !== 'GET') {
          next()
          return
        }

        try {
          const idUser = new URL(req.url ?? '/', 'http://localhost').searchParams.get('id_user')?.trim()
          if (!idUser) {
            respond(res, 400, { error: 'Falta el identificador del usuario.' })
            return
          }

          const users = JSON.parse(await fs.readFile(usersFile, 'utf8')) as UserRecord[]
          const user = users.find((item) => item.id_user === idUser)
          if (!user) {
            respond(res, 404, { error: 'No existe ninguna cuenta con ese identificador.' })
            return
          }

          respond(res, 200, {
            visibility: user.profileVisibility === 'private' ? 'private' : 'public',
            profile: getVisibleProfile(user),
          })
        } catch (error) {
          console.error('Error al consultar el perfil:', error)
          respond(res, 500, { error: 'No se pudo consultar el perfil.' })
        }
      })

      // HU-16 / SCRUM-95: eliminar la cuenta y todos sus datos personales.
      // Comparte ruta con el registro (POST): cada middleware atiende solo su método y hace next() con el resto.
      server.middlewares.use('/api/users', async (req, res, next) => {
        if (req.method !== 'DELETE') {
          next()
          return
        }

        try {
          const body = await readBody(req) as { id_user?: unknown; password?: unknown }
          if (!body || typeof body.id_user !== 'string' || !body.id_user.trim() || typeof body.password !== 'string' || !body.password) {
            respond(res, 400, { error: 'Faltan datos obligatorios para eliminar la cuenta.' })
            return
          }

          const users = JSON.parse(await fs.readFile(usersFile, 'utf8')) as UserRecord[]
          const user = users.find((item) => item.id_user === body.id_user)
          if (!user) {
            respond(res, 404, { error: 'No existe ninguna cuenta con ese identificador.' })
            return
          }

          // Sin tokens, la contraseña es la prueba de que quien borra es el propio usuario
          if (user.password !== body.password) {
            respond(res, 401, { error: 'La contraseña no es correcta.' })
            return
          }

          // Borrado en cascada: consentimiento, preferencias, salud, rutinas... viven dentro del registro
          const remainingUsers = users.filter((item) => item.id_user !== body.id_user)
          await fs.writeFile(usersFile, `${JSON.stringify(remainingUsers, null, 2)}\n`)
          respond(res, 200, { success: true })
        } catch (error) {
          console.error('Error al eliminar la cuenta:', error)
          respond(res, 500, { error: 'No se pudo eliminar la cuenta.' })
        }
      })

      server.middlewares.use('/api/verification/resend', async (req, res, next) => {
        if (req.method !== 'POST') {
          next()
          return
        }

        try {
          const body = await readBody(req) as { email?: string }
          const email = body.email?.trim()
          if (!email || !email.includes('@')) {
            respond(res, 400, { error: 'Introduce un correo válido.' })
            return
          }

          const users = JSON.parse(await fs.readFile(usersFile, 'utf8')) as UserRecord[]
          const user = users.find((item) => item.email.trim().toLowerCase() === email.toLowerCase())
          if (!user || user.emailVerified !== false) {
            respond(res, 404, { error: 'No hay una cuenta pendiente de verificación con ese correo.' })
            return
          }

          respond(res, 200, { success: true, demoCode: DEMO_VERIFICATION_CODE })
        } catch (error) {
          console.error('Error al reenviar el código de demostración:', error)
          respond(res, 500, { error: 'No se pudo generar el código de demostración.' })
        }
      })

      server.middlewares.use('/api/verification/verify', async (req, res, next) => {
        if (req.method !== 'POST') {
          next()
          return
        }

        try {
          const body = await readBody(req) as { email?: string; code?: string }
          const email = body.email?.trim().toLowerCase()
          const code = body.code?.trim()
          if (!email || !code || code !== DEMO_VERIFICATION_CODE) {
            respond(res, 400, { error: 'El código no es válido. En esta demo, el código es 1234.' })
            return
          }

          const users = JSON.parse(await fs.readFile(usersFile, 'utf8')) as UserRecord[]
          const user = users.find((item) => item.email.trim().toLowerCase() === email)
          if (!user) {
            respond(res, 404, { error: 'No se encontró la cuenta pendiente de verificación.' })
            return
          }
          user.emailVerified = true
          await fs.writeFile(usersFile, `${JSON.stringify(users, null, 2)}\n`)
          await fs.writeFile(usersFile, `${JSON.stringify(users, null, 2)}\n`)
          respond(res, 200, { success: true })
        } catch (error) {
          console.error('Error al verificar el código:', error)
          const message = error instanceof Error ? error.message : 'No se pudo verificar el código.'
          respond(res, 500, { error: message })
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), usersApi()],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
  },
})
