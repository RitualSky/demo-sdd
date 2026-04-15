## Demo Spec-kit

1. Instalar `UV` 

```
powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
```
2. Crear una carpeta 

```
mkdir DemoSpec
```

3. Entrar a la carpeta `DemoSpec` y ejecutar:

```
uv tool install specify-cli --from git+https://github.com/github/spec-kit.git
```

4. Ejecutar y seleccionar el asistente IA preferido

```
// Ejecutar en la carpeta actual
spec init .
```

5. Abrir el asistente IA y ejecutar:

```
/speckit-constitution Create principles focused on code quality, testing standards, user experience consistency, and performance requirements
```

6. Ejecutar:

```
/speckit-specify Build an application that can help me organize my photos in separate photo albums. Albums are grouped by date and can be re-organized by dragging and dropping on the main page. Albums are never in other nested albums. Within each album, photos are previewed in a tile-like interface.
```

7. Ejecutar:

```
/speckit-plan The application uses Vite with minimal number of libraries. Use vanilla HTML, CSS, and JavaScript as much as possible. Images are not uploaded anywhere and metadata is stored in a local SQLite database.
```

8. Ejecutar:

```
/speckit-tasks
```

9. Ejecutar:

```
/speckit-implement
```

10. Una vez creado el client y server ejecutar la aplicación:

```
  To run the app

  # Terminal 1
  npm run server

  # Terminal 2
  npm run dev
  # Open http://localhost:5173

```