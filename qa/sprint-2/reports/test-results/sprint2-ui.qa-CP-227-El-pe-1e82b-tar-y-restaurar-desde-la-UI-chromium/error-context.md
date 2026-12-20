# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: sprint2-ui.qa.spec.ts >> CP-227 El permiso Registrar cliente se puede quitar y restaurar desde la UI
- Location: sprint-2/e2e/tests/sprint2-ui.qa.spec.ts:498:1

# Error details

```
Test timeout of 120000ms exceeded.
```

```
Error: locator.check: Test timeout of 120000ms exceeded.
Call log:
  - waiting for getByRole('checkbox', { name: 'Registrar clientes', exact: true })

```

# Page snapshot

```yaml
- generic [ref=f1e3]:
  - complementary [ref=f1e4]:
    - generic [ref=f1e6]:
      - strong [ref=f1e7]: VetManage
      - generic [ref=f1e8]: Gestión veterinaria
    - navigation "Navegación principal" [ref=f1e9]:
      - generic [ref=f1e10]: Principal
      - link "Resumen" [ref=f1e11] [cursor=pointer]:
        - /url: /
      - generic [ref=f1e15]: Operación
      - link "Historial de ventas" [ref=f1e16] [cursor=pointer]:
        - /url: /inventory/sales
      - button "Agenda" [expanded] [ref=f1e21] [cursor=pointer]
      - generic [ref=f1e28]:
        - link "Recursos disponibles" [ref=f1e29] [cursor=pointer]:
          - /url: /appointments/resources
        - link "Horarios base" [ref=f1e34] [cursor=pointer]:
          - /url: /appointments/work-schedules
        - link "Turnos de sábado" [ref=f1e39] [cursor=pointer]:
          - /url: /appointments/saturday-shifts
        - link "Bloqueos" [ref=f1e45] [cursor=pointer]:
          - /url: /appointments/blocks
        - link "Tarifas" [ref=f1e50] [cursor=pointer]:
          - /url: /appointments/rates
      - button "Inventario" [expanded] [ref=f1e55] [cursor=pointer]
      - generic [ref=f1e62]:
        - link "Productos" [ref=f1e63] [cursor=pointer]:
          - /url: /inventory/products
        - link "Categorías" [ref=f1e68] [cursor=pointer]:
          - /url: /inventory/categories
        - link "Marcas" [ref=f1e72] [cursor=pointer]:
          - /url: /inventory/brands
      - generic [ref=f1e77]: Administración
      - link "Usuarios" [ref=f1e78] [cursor=pointer]:
        - /url: /users
      - link "Permisos por rol" [ref=f1e84] [cursor=pointer]:
        - /url: /roles/permissions
    - button "Notificaciones" [ref=f1e89] [cursor=pointer]
    - button "Andrea Administradora QA Administrador" [ref=f1e95] [cursor=pointer]:
      - generic [aria-hidden] [ref=f1e96]: AA
      - generic [ref=f1e97]:
        - strong [ref=f1e98]: Andrea Administradora QA
        - generic [ref=f1e99]: Administrador
  - main [ref=f1e102]:
    - generic [ref=f1e103]:
      - link "← Salir" [ref=f1e104] [cursor=pointer]:
        - /url: /
      - generic [ref=f1e106]:
        - generic [ref=f1e107]: Administración · Roles
        - heading "Gestionar permisos por rol" [level=2] [ref=f1e108]
        - paragraph [ref=f1e109]: Active o retire permisos para controlar las funciones disponibles en cada rol.
      - generic [ref=f1e111]:
        - text: Rol
        - combobox "Seleccionar rol" [ref=f1e112]:
          - option "Administrador"
          - option "Bodeguero"
          - option "Cajero"
          - option "Cliente"
          - option "Gerente"
          - option "Recepcionista" [selected]
          - option "Técnico Veterinario"
          - option "Veterinario"
      - generic [ref=f1e113]:
        - region "appointments" [ref=f1e114]:
          - generic [ref=f1e115]:
            - heading "appointments" [level=3] [ref=f1e116]
            - generic [ref=f1e117]: 4 permisos
          - list [ref=f1e118]:
            - listitem [ref=f1e119]:
              - generic [ref=f1e120] [cursor=pointer]:
                - checkbox "Cancelar citas sin pagos aprobados" [checked] [ref=f1e121]
                - generic [ref=f1e122]:
                  - strong [ref=f1e123]: Cancelar citas sin pagos aprobados
                  - generic [ref=f1e124]: appointments:cancel
            - listitem [ref=f1e125]:
              - generic [ref=f1e126] [cursor=pointer]:
                - checkbox "Consultar citas" [checked] [ref=f1e127]
                - generic [ref=f1e128]:
                  - strong [ref=f1e129]: Consultar citas
                  - generic [ref=f1e130]: appointments:read
            - listitem [ref=f1e131]:
              - generic [ref=f1e132] [cursor=pointer]:
                - checkbox "Modificar fecha, hora, veterinario o consultorio de una cita" [checked] [ref=f1e133]
                - generic [ref=f1e134]:
                  - strong [ref=f1e135]: Modificar fecha, hora, veterinario o consultorio de una cita
                  - generic [ref=f1e136]: appointments:update
            - listitem [ref=f1e137]:
              - generic [ref=f1e138] [cursor=pointer]:
                - checkbox "Registrar citas presenciales" [checked] [ref=f1e139]
                - generic [ref=f1e140]:
                  - strong [ref=f1e141]: Registrar citas presenciales
                  - generic [ref=f1e142]: appointments:create
        - region "Auditoría" [ref=f1e143]:
          - generic [ref=f1e144]:
            - heading "Auditoría" [level=3] [ref=f1e145]
            - generic [ref=f1e146]: 2 permisos
          - list [ref=f1e147]:
            - listitem [ref=f1e148]:
              - generic [ref=f1e149] [cursor=pointer]:
                - checkbox "Consultar auditoría" [ref=f1e150]
                - generic [ref=f1e151]:
                  - strong [ref=f1e152]: Consultar auditoría
                  - generic [ref=f1e153]: audit:read
            - listitem [ref=f1e154]:
              - generic [ref=f1e155] [cursor=pointer]:
                - checkbox "Exportar auditoría" [ref=f1e156]
                - generic [ref=f1e157]:
                  - strong [ref=f1e158]: Exportar auditoría
                  - generic [ref=f1e159]: audit:export
        - region "Sucursales" [ref=f1e160]:
          - generic [ref=f1e161]:
            - heading "Sucursales" [level=3] [ref=f1e162]
            - generic [ref=f1e163]: 1 permisos
          - list [ref=f1e164]:
            - listitem [ref=f1e165]:
              - generic [ref=f1e166] [cursor=pointer]:
                - checkbox "Consultar sucursales, salas y servicios" [checked] [ref=f1e167]
                - generic [ref=f1e168]:
                  - strong [ref=f1e169]: Consultar sucursales, salas y servicios
                  - generic [ref=f1e170]: branches:read
        - region "breeds" [ref=f1e171]:
          - generic [ref=f1e172]:
            - heading "breeds" [level=3] [ref=f1e173]
            - generic [ref=f1e174]: 4 permisos
          - list [ref=f1e175]:
            - listitem [ref=f1e176]:
              - generic [ref=f1e177] [cursor=pointer]:
                - checkbox "Activar e inactivar razas" [ref=f1e178]
                - generic [ref=f1e179]:
                  - strong [ref=f1e180]: Activar e inactivar razas
                  - generic [ref=f1e181]: breeds:change-status
            - listitem [ref=f1e182]:
              - generic [ref=f1e183] [cursor=pointer]:
                - checkbox "Actualizar razas" [ref=f1e184]
                - generic [ref=f1e185]:
                  - strong [ref=f1e186]: Actualizar razas
                  - generic [ref=f1e187]: breeds:update
            - listitem [ref=f1e188]:
              - generic [ref=f1e189] [cursor=pointer]:
                - checkbox "Consultar razas" [checked] [ref=f1e190]
                - generic [ref=f1e191]:
                  - strong [ref=f1e192]: Consultar razas
                  - generic [ref=f1e193]: breeds:read
            - listitem [ref=f1e194]:
              - generic [ref=f1e195] [cursor=pointer]:
                - checkbox "Registrar razas" [ref=f1e196]
                - generic [ref=f1e197]:
                  - strong [ref=f1e198]: Registrar razas
                  - generic [ref=f1e199]: breeds:create
        - region "calendar" [ref=f1e200]:
          - generic [ref=f1e201]:
            - heading "calendar" [level=3] [ref=f1e202]
            - generic [ref=f1e203]: 1 permisos
          - list [ref=f1e204]:
            - listitem [ref=f1e205]:
              - generic [ref=f1e206] [cursor=pointer]:
                - checkbox "Consultar calendario y detalle de citas" [checked] [ref=f1e207]
                - generic [ref=f1e208]:
                  - strong [ref=f1e209]: Consultar calendario y detalle de citas
                  - generic [ref=f1e210]: calendar:read
        - region "Clientes" [ref=f1e211]:
          - generic [ref=f1e212]:
            - heading "Clientes" [level=3] [ref=f1e213]
            - generic [ref=f1e214]: 6 permisos
          - list [ref=f1e215]:
            - listitem [ref=f1e216]:
              - generic [ref=f1e217] [cursor=pointer]:
                - checkbox "Activar clientes" [checked] [ref=f1e218]
                - generic [ref=f1e219]:
                  - strong [ref=f1e220]: Activar clientes
                  - generic [ref=f1e221]: clients:activate
            - listitem [ref=f1e222]:
              - generic [ref=f1e223] [cursor=pointer]:
                - checkbox "Actualizar clientes" [checked] [ref=f1e224]
                - generic [ref=f1e225]:
                  - strong [ref=f1e226]: Actualizar clientes
                  - generic [ref=f1e227]: clients:update
            - listitem [ref=f1e228]:
              - generic [ref=f1e229] [cursor=pointer]:
                - checkbox "Consultar clientes" [checked] [ref=f1e230]
                - generic [ref=f1e231]:
                  - strong [ref=f1e232]: Consultar clientes
                  - generic [ref=f1e233]: clients:read
            - listitem [ref=f1e234]:
              - generic [ref=f1e235] [cursor=pointer]:
                - checkbox "Dar de baja clientes" [ref=f1e236]
                - generic [ref=f1e237]:
                  - strong [ref=f1e238]: Dar de baja clientes
                  - generic [ref=f1e239]: clients:deactivate
            - listitem [ref=f1e240]:
              - generic [ref=f1e241] [cursor=pointer]:
                - checkbox "Inactivar clientes" [checked] [ref=f1e242]
                - generic [ref=f1e243]:
                  - strong [ref=f1e244]: Inactivar clientes
                  - generic [ref=f1e245]: clients:inactivate
            - listitem [ref=f1e246]:
              - generic [ref=f1e247] [cursor=pointer]:
                - checkbox "Registrar cliente" [ref=f1e248]
                - generic [ref=f1e249]:
                  - strong [ref=f1e250]: Registrar cliente
                  - generic [ref=f1e251]: clients:create
        - region "Archivos clínicos" [ref=f1e252]:
          - generic [ref=f1e253]:
            - heading "Archivos clínicos" [level=3] [ref=f1e254]
            - generic [ref=f1e255]: 4 permisos
          - list [ref=f1e256]:
            - listitem [ref=f1e257]:
              - generic [ref=f1e258] [cursor=pointer]:
                - checkbox "Actualizar información de archivos clínicos" [ref=f1e259]
                - generic [ref=f1e260]:
                  - strong [ref=f1e261]: Actualizar información de archivos clínicos
                  - generic [ref=f1e262]: clinical-files:update
            - listitem [ref=f1e263]:
              - generic [ref=f1e264] [cursor=pointer]:
                - checkbox "Adjuntar archivos clínicos" [ref=f1e265]
                - generic [ref=f1e266]:
                  - strong [ref=f1e267]: Adjuntar archivos clínicos
                  - generic [ref=f1e268]: clinical-files:create
            - listitem [ref=f1e269]:
              - generic [ref=f1e270] [cursor=pointer]:
                - checkbox "Consultar y visualizar archivos clínicos" [ref=f1e271]
                - generic [ref=f1e272]:
                  - strong [ref=f1e273]: Consultar y visualizar archivos clínicos
                  - generic [ref=f1e274]: clinical-files:read
            - listitem [ref=f1e275]:
              - generic [ref=f1e276] [cursor=pointer]:
                - checkbox "Retirar archivos clínicos" [ref=f1e277]
                - generic [ref=f1e278]:
                  - strong [ref=f1e279]: Retirar archivos clínicos
                  - generic [ref=f1e280]: clinical-files:remove
        - region "Atención clínica" [ref=f1e281]:
          - generic [ref=f1e282]:
            - heading "Atención clínica" [level=3] [ref=f1e283]
            - generic [ref=f1e284]: 2 permisos
          - list [ref=f1e285]:
            - listitem [ref=f1e286]:
              - generic [ref=f1e287] [cursor=pointer]:
                - checkbox "Corregir atención clínica" [ref=f1e288]
                - generic [ref=f1e289]:
                  - strong [ref=f1e290]: Corregir atención clínica
                  - generic [ref=f1e291]: consultations:correct
            - listitem [ref=f1e292]:
              - generic [ref=f1e293] [cursor=pointer]:
                - checkbox "Registrar atención clínica" [ref=f1e294]
                - generic [ref=f1e295]:
                  - strong [ref=f1e296]: Registrar atención clínica
                  - generic [ref=f1e297]: consultations:create
        - region "Disponibilidad diaria" [ref=f1e298]:
          - generic [ref=f1e299]:
            - heading "Disponibilidad diaria" [level=3] [ref=f1e300]
            - generic [ref=f1e301]: 2 permisos
          - list [ref=f1e302]:
            - listitem [ref=f1e303]:
              - generic [ref=f1e304] [cursor=pointer]:
                - checkbox "Consultar disponibilidad diaria" [ref=f1e305]
                - generic [ref=f1e306]:
                  - strong [ref=f1e307]: Consultar disponibilidad diaria
                  - generic [ref=f1e308]: daily-availability:read
            - listitem [ref=f1e309]:
              - generic [ref=f1e310] [cursor=pointer]:
                - checkbox "Definir la disponibilidad diaria propia" [ref=f1e311]
                - generic [ref=f1e312]:
                  - strong [ref=f1e313]: Definir la disponibilidad diaria propia
                  - generic [ref=f1e314]: daily-availability:manage-own
        - region "Desparasitaciones" [ref=f1e315]:
          - generic [ref=f1e316]:
            - heading "Desparasitaciones" [level=3] [ref=f1e317]
            - generic [ref=f1e318]: 4 permisos
          - list [ref=f1e319]:
            - listitem [ref=f1e320]:
              - generic [ref=f1e321] [cursor=pointer]:
                - checkbox "Anular desparasitaciones" [ref=f1e322]
                - generic [ref=f1e323]:
                  - strong [ref=f1e324]: Anular desparasitaciones
                  - generic [ref=f1e325]: deworming:void
            - listitem [ref=f1e326]:
              - generic [ref=f1e327] [cursor=pointer]:
                - checkbox "Consultar desparasitaciones" [ref=f1e328]
                - generic [ref=f1e329]:
                  - strong [ref=f1e330]: Consultar desparasitaciones
                  - generic [ref=f1e331]: deworming:read
            - listitem [ref=f1e332]:
              - generic [ref=f1e333] [cursor=pointer]:
                - checkbox "Editar desparasitaciones" [ref=f1e334]
                - generic [ref=f1e335]:
                  - strong [ref=f1e336]: Editar desparasitaciones
                  - generic [ref=f1e337]: deworming:update
            - listitem [ref=f1e338]:
              - generic [ref=f1e339] [cursor=pointer]:
                - checkbox "Registrar desparasitaciones" [ref=f1e340]
                - generic [ref=f1e341]:
                  - strong [ref=f1e342]: Registrar desparasitaciones
                  - generic [ref=f1e343]: deworming:create
        - region "Diagnósticos" [ref=f1e344]:
          - generic [ref=f1e345]:
            - heading "Diagnósticos" [level=3] [ref=f1e346]
            - generic [ref=f1e347]: 1 permisos
          - list [ref=f1e348]:
            - listitem [ref=f1e349]:
              - generic [ref=f1e350] [cursor=pointer]:
                - checkbox "Registrar diagnóstico" [ref=f1e351]
                - generic [ref=f1e352]:
                  - strong [ref=f1e353]: Registrar diagnóstico
                  - generic [ref=f1e354]: diagnoses:create
        - region "Inventario" [ref=f1e355]:
          - generic [ref=f1e356]:
            - heading "Inventario" [level=3] [ref=f1e357]
            - generic [ref=f1e358]: 13 permisos
          - list [ref=f1e359]:
            - listitem [ref=f1e360]:
              - generic [ref=f1e361] [cursor=pointer]:
                - checkbox "Ajustar existencias" [ref=f1e362]
                - generic [ref=f1e363]:
                  - strong [ref=f1e364]: Ajustar existencias
                  - generic [ref=f1e365]: inventory:adjust-stock
            - listitem [ref=f1e366]:
              - generic [ref=f1e367] [cursor=pointer]:
                - checkbox "Configurar IVA por categoría" [ref=f1e368]
                - generic [ref=f1e369]:
                  - strong [ref=f1e370]: Configurar IVA por categoría
                  - generic [ref=f1e371]: inventory:configure-vat
            - listitem [ref=f1e372]:
              - generic [ref=f1e373] [cursor=pointer]:
                - checkbox "Configurar promociones de inventario" [ref=f1e374]
                - generic [ref=f1e375]:
                  - strong [ref=f1e376]: Configurar promociones de inventario
                  - generic [ref=f1e377]: inventory:configure-promotions
            - listitem [ref=f1e378]:
              - generic [ref=f1e379] [cursor=pointer]:
                - checkbox "Consultar inventario" [ref=f1e380]
                - generic [ref=f1e381]:
                  - strong [ref=f1e382]: Consultar inventario
                  - generic [ref=f1e383]: inventory:read
            - listitem [ref=f1e384]:
              - generic [ref=f1e385] [cursor=pointer]:
                - checkbox "Consultar reportes de inventario" [ref=f1e386]
                - generic [ref=f1e387]:
                  - strong [ref=f1e388]: Consultar reportes de inventario
                  - generic [ref=f1e389]: inventory:read-reports
            - listitem [ref=f1e390]:
              - generic [ref=f1e391] [cursor=pointer]:
                - checkbox "Gestionar categorías" [ref=f1e392]
                - generic [ref=f1e393]:
                  - strong [ref=f1e394]: Gestionar categorías
                  - generic [ref=f1e395]: inventory:manage-categories
            - listitem [ref=f1e396]:
              - generic [ref=f1e397] [cursor=pointer]:
                - checkbox "Gestionar marcas" [ref=f1e398]
                - generic [ref=f1e399]:
                  - strong [ref=f1e400]: Gestionar marcas
                  - generic [ref=f1e401]: inventory:manage-brands
            - listitem [ref=f1e402]:
              - generic [ref=f1e403] [cursor=pointer]:
                - checkbox "Gestionar productos" [ref=f1e404]
                - generic [ref=f1e405]:
                  - strong [ref=f1e406]: Gestionar productos
                  - generic [ref=f1e407]: inventory:manage-products
            - listitem [ref=f1e408]:
              - generic [ref=f1e409] [cursor=pointer]:
                - checkbox "Registrar bajas por daño o pérdida" [ref=f1e410]
                - generic [ref=f1e411]:
                  - strong [ref=f1e412]: Registrar bajas por daño o pérdida
                  - generic [ref=f1e413]: inventory:register-write-off
            - listitem [ref=f1e414]:
              - generic [ref=f1e415] [cursor=pointer]:
                - checkbox "Registrar devoluciones de accesorios" [ref=f1e416]
                - generic [ref=f1e417]:
                  - strong [ref=f1e418]: Registrar devoluciones de accesorios
                  - generic [ref=f1e419]: inventory:register-sale-return
            - listitem [ref=f1e420]:
              - generic [ref=f1e421] [cursor=pointer]:
                - checkbox "Registrar entradas de inventario" [ref=f1e422]
                - generic [ref=f1e423]:
                  - strong [ref=f1e424]: Registrar entradas de inventario
                  - generic [ref=f1e425]: inventory:register-entry
            - listitem [ref=f1e426]:
              - generic [ref=f1e427] [cursor=pointer]:
                - checkbox "Registrar salidas de inventario" [ref=f1e428]
                - generic [ref=f1e429]:
                  - strong [ref=f1e430]: Registrar salidas de inventario
                  - generic [ref=f1e431]: inventory:register-exit
            - listitem [ref=f1e432]:
              - generic [ref=f1e433] [cursor=pointer]:
                - checkbox "Registrar salidas por uso clínico" [ref=f1e434]
                - generic [ref=f1e435]:
                  - strong [ref=f1e436]: Registrar salidas por uso clínico
                  - generic [ref=f1e437]: inventory:register-clinical-use
        - region "Historia clínica" [ref=f1e438]:
          - generic [ref=f1e439]:
            - heading "Historia clínica" [level=3] [ref=f1e440]
            - generic [ref=f1e441]: 2 permisos
          - list [ref=f1e442]:
            - listitem [ref=f1e443]:
              - generic [ref=f1e444] [cursor=pointer]:
                - checkbox "Registrar historia clínica" [ref=f1e445]
                - generic [ref=f1e446]:
                  - strong [ref=f1e447]: Registrar historia clínica
                  - generic [ref=f1e448]: medical-history:create
            - listitem [ref=f1e449]:
              - generic [ref=f1e450] [cursor=pointer]:
                - checkbox "Consultar historia clínica" [ref=f1e451]
                - generic [ref=f1e452]:
                  - strong [ref=f1e453]: Consultar historia clínica
                  - generic [ref=f1e454]: medical-history:read
        - region "Pacientes" [ref=f1e455]:
          - generic [ref=f1e456]:
            - heading "Pacientes" [level=3] [ref=f1e457]
            - generic [ref=f1e458]: 6 permisos
          - list [ref=f1e459]:
            - listitem [ref=f1e460]:
              - generic [ref=f1e461] [cursor=pointer]:
                - checkbox "Activar pacientes" [checked] [ref=f1e462]
                - generic [ref=f1e463]:
                  - strong [ref=f1e464]: Activar pacientes
                  - generic [ref=f1e465]: pets:activate
            - listitem [ref=f1e466]:
              - generic [ref=f1e467] [cursor=pointer]:
                - checkbox "Actualizar pacientes" [checked] [ref=f1e468]
                - generic [ref=f1e469]:
                  - strong [ref=f1e470]: Actualizar pacientes
                  - generic [ref=f1e471]: pets:update
            - listitem [ref=f1e472]:
              - generic [ref=f1e473] [cursor=pointer]:
                - checkbox "Consultar pacientes" [checked] [ref=f1e474]
                - generic [ref=f1e475]:
                  - strong [ref=f1e476]: Consultar pacientes
                  - generic [ref=f1e477]: pets:read
            - listitem [ref=f1e478]:
              - generic [ref=f1e479] [cursor=pointer]:
                - checkbox "Dar de baja pacientes" [ref=f1e480]
                - generic [ref=f1e481]:
                  - strong [ref=f1e482]: Dar de baja pacientes
                  - generic [ref=f1e483]: pets:deactivate
            - listitem [ref=f1e484]:
              - generic [ref=f1e485] [cursor=pointer]:
                - checkbox "Inactivar pacientes" [checked] [ref=f1e486]
                - generic [ref=f1e487]:
                  - strong [ref=f1e488]: Inactivar pacientes
                  - generic [ref=f1e489]: pets:inactivate
            - listitem [ref=f1e490]:
              - generic [ref=f1e491] [cursor=pointer]:
                - checkbox "Registrar pacientes" [checked] [ref=f1e492]
                - generic [ref=f1e493]:
                  - strong [ref=f1e494]: Registrar pacientes
                  - generic [ref=f1e495]: pets:create
        - region "Recetas" [ref=f1e496]:
          - generic [ref=f1e497]:
            - heading "Recetas" [level=3] [ref=f1e498]
            - generic [ref=f1e499]: 3 permisos
          - list [ref=f1e500]:
            - listitem [ref=f1e501]:
              - generic [ref=f1e502] [cursor=pointer]:
                - checkbox "Consultar recetas" [ref=f1e503]
                - generic [ref=f1e504]:
                  - strong [ref=f1e505]: Consultar recetas
                  - generic [ref=f1e506]: prescriptions:read
            - listitem [ref=f1e507]:
              - generic [ref=f1e508] [cursor=pointer]:
                - checkbox "Generar receta en PDF" [ref=f1e509]
                - generic [ref=f1e510]:
                  - strong [ref=f1e511]: Generar receta en PDF
                  - generic [ref=f1e512]: prescriptions:export
            - listitem [ref=f1e513]:
              - generic [ref=f1e514] [cursor=pointer]:
                - checkbox "Registrar y editar recetas" [ref=f1e515]
                - generic [ref=f1e516]:
                  - strong [ref=f1e517]: Registrar y editar recetas
                  - generic [ref=f1e518]: prescriptions:manage
        - region "Informes de procedimientos" [ref=f1e519]:
          - generic [ref=f1e520]:
            - heading "Informes de procedimientos" [level=3] [ref=f1e521]
            - generic [ref=f1e522]: 2 permisos
          - list [ref=f1e523]:
            - listitem [ref=f1e524]:
              - generic [ref=f1e525] [cursor=pointer]:
                - checkbox "Corregir informes de procedimiento" [ref=f1e526]
                - generic [ref=f1e527]:
                  - strong [ref=f1e528]: Corregir informes de procedimiento
                  - generic [ref=f1e529]: procedure-reports:correct
            - listitem [ref=f1e530]:
              - generic [ref=f1e531] [cursor=pointer]:
                - checkbox "Registrar informes de procedimiento" [ref=f1e532]
                - generic [ref=f1e533]:
                  - strong [ref=f1e534]: Registrar informes de procedimiento
                  - generic [ref=f1e535]: procedure-reports:create
        - region "Tipos de procedimiento" [ref=f1e536]:
          - generic [ref=f1e537]:
            - heading "Tipos de procedimiento" [level=3] [ref=f1e538]
            - generic [ref=f1e539]: 3 permisos
          - list [ref=f1e540]:
            - listitem [ref=f1e541]:
              - generic [ref=f1e542] [cursor=pointer]:
                - checkbox "Consultar tipos de procedimiento" [ref=f1e543]
                - generic [ref=f1e544]:
                  - strong [ref=f1e545]: Consultar tipos de procedimiento
                  - generic [ref=f1e546]: procedure-types:read
            - listitem [ref=f1e547]:
              - generic [ref=f1e548] [cursor=pointer]:
                - checkbox "Inactivar tipos de procedimiento" [ref=f1e549]
                - generic [ref=f1e550]:
                  - strong [ref=f1e551]: Inactivar tipos de procedimiento
                  - generic [ref=f1e552]: procedure-types:inactivate
            - listitem [ref=f1e553]:
              - generic [ref=f1e554] [cursor=pointer]:
                - checkbox "Registrar tipos de procedimiento" [ref=f1e555]
                - generic [ref=f1e556]:
                  - strong [ref=f1e557]: Registrar tipos de procedimiento
                  - generic [ref=f1e558]: procedure-types:create
        - region "Procedimientos" [ref=f1e559]:
          - generic [ref=f1e560]:
            - heading "Procedimientos" [level=3] [ref=f1e561]
            - generic [ref=f1e562]: 3 permisos
          - list [ref=f1e563]:
            - listitem [ref=f1e564]:
              - generic [ref=f1e565] [cursor=pointer]:
                - checkbox "Consultar procedimientos del catálogo" [ref=f1e566]
                - generic [ref=f1e567]:
                  - strong [ref=f1e568]: Consultar procedimientos del catálogo
                  - generic [ref=f1e569]: procedures:read
            - listitem [ref=f1e570]:
              - generic [ref=f1e571] [cursor=pointer]:
                - checkbox "Dar de baja procedimientos del catálogo" [ref=f1e572]
                - generic [ref=f1e573]:
                  - strong [ref=f1e574]: Dar de baja procedimientos del catálogo
                  - generic [ref=f1e575]: procedures:deactivate
            - listitem [ref=f1e576]:
              - generic [ref=f1e577] [cursor=pointer]:
                - checkbox "Registrar procedimientos del catálogo" [ref=f1e578]
                - generic [ref=f1e579]:
                  - strong [ref=f1e580]: Registrar procedimientos del catálogo
                  - generic [ref=f1e581]: procedures:create
        - region "purchase-orders" [ref=f1e582]:
          - generic [ref=f1e583]:
            - heading "purchase-orders" [level=3] [ref=f1e584]
            - generic [ref=f1e585]: 3 permisos
          - list [ref=f1e586]:
            - listitem [ref=f1e587]:
              - generic [ref=f1e588] [cursor=pointer]:
                - checkbox "Consultar órdenes de compra" [ref=f1e589]
                - generic [ref=f1e590]:
                  - strong [ref=f1e591]: Consultar órdenes de compra
                  - generic [ref=f1e592]: purchase-orders:read
            - listitem [ref=f1e593]:
              - generic [ref=f1e594] [cursor=pointer]:
                - checkbox "Elaborar órdenes de compra" [ref=f1e595]
                - generic [ref=f1e596]:
                  - strong [ref=f1e597]: Elaborar órdenes de compra
                  - generic [ref=f1e598]: purchase-orders:create
            - listitem [ref=f1e599]:
              - generic [ref=f1e600] [cursor=pointer]:
                - checkbox "Registrar la recepción de órdenes de compra" [ref=f1e601]
                - generic [ref=f1e602]:
                  - strong [ref=f1e603]: Registrar la recepción de órdenes de compra
                  - generic [ref=f1e604]: purchase-orders:receive
        - region "Tarifas" [ref=f1e605]:
          - generic [ref=f1e606]:
            - heading "Tarifas" [level=3] [ref=f1e607]
            - generic [ref=f1e608]: 2 permisos
          - list [ref=f1e609]:
            - listitem [ref=f1e610]:
              - generic [ref=f1e611] [cursor=pointer]:
                - checkbox "Consultar tarifas" [checked] [ref=f1e612]
                - generic [ref=f1e613]:
                  - strong [ref=f1e614]: Consultar tarifas
                  - generic [ref=f1e615]: rates:read
            - listitem [ref=f1e616]:
              - generic [ref=f1e617] [cursor=pointer]:
                - checkbox "Mantener el catálogo de tarifas" [ref=f1e618]
                - generic [ref=f1e619]:
                  - strong [ref=f1e620]: Mantener el catálogo de tarifas
                  - generic [ref=f1e621]: rates:manage
        - region "Recursos" [ref=f1e622]:
          - generic [ref=f1e623]:
            - heading "Recursos" [level=3] [ref=f1e624]
            - generic [ref=f1e625]: 1 permisos
          - list [ref=f1e626]:
            - listitem [ref=f1e627]:
              - generic [ref=f1e628] [cursor=pointer]:
                - checkbox "Consultar recursos disponibles" [checked] [ref=f1e629]
                - generic [ref=f1e630]:
                  - strong [ref=f1e631]: Consultar recursos disponibles
                  - generic [ref=f1e632]: resources:read-availability
        - region "Permisos por rol" [ref=f1e633]:
          - generic [ref=f1e634]:
            - heading "Permisos por rol" [level=3] [ref=f1e635]
            - generic [ref=f1e636]: 1 permisos
          - list [ref=f1e637]:
            - listitem [ref=f1e638]:
              - generic [ref=f1e639] [cursor=pointer]:
                - checkbox "Gestionar permisos por rol" [ref=f1e640]
                - generic [ref=f1e641]:
                  - strong [ref=f1e642]: Gestionar permisos por rol
                  - generic [ref=f1e643]: roles:manage-permissions
        - region "Turnos de sábado" [ref=f1e644]:
          - generic [ref=f1e645]:
            - heading "Turnos de sábado" [level=3] [ref=f1e646]
            - generic [ref=f1e647]: 2 permisos
          - list [ref=f1e648]:
            - listitem [ref=f1e649]:
              - generic [ref=f1e650] [cursor=pointer]:
                - checkbox "Asignar turnos de sábado" [ref=f1e651]
                - generic [ref=f1e652]:
                  - strong [ref=f1e653]: Asignar turnos de sábado
                  - generic [ref=f1e654]: saturday-shifts:manage
            - listitem [ref=f1e655]:
              - generic [ref=f1e656] [cursor=pointer]:
                - checkbox "Consultar turnos de sábado" [ref=f1e657]
                - generic [ref=f1e658]:
                  - strong [ref=f1e659]: Consultar turnos de sábado
                  - generic [ref=f1e660]: saturday-shifts:read
        - region "Bloqueos de horario" [ref=f1e661]:
          - generic [ref=f1e662]:
            - heading "Bloqueos de horario" [level=3] [ref=f1e663]
            - generic [ref=f1e664]: 3 permisos
          - list [ref=f1e665]:
            - listitem [ref=f1e666]:
              - generic [ref=f1e667] [cursor=pointer]:
                - checkbox "Consultar bloqueos de horario" [checked] [ref=f1e668]
                - generic [ref=f1e669]:
                  - strong [ref=f1e670]: Consultar bloqueos de horario
                  - generic [ref=f1e671]: schedule-blocks:read
            - listitem [ref=f1e672]:
              - generic [ref=f1e673] [cursor=pointer]:
                - checkbox "Eliminar bloqueos de horario" [ref=f1e674]
                - generic [ref=f1e675]:
                  - strong [ref=f1e676]: Eliminar bloqueos de horario
                  - generic [ref=f1e677]: schedule-blocks:remove
            - listitem [ref=f1e678]:
              - generic [ref=f1e679] [cursor=pointer]:
                - checkbox "Registrar bloqueos de horario" [ref=f1e680]
                - generic [ref=f1e681]:
                  - strong [ref=f1e682]: Registrar bloqueos de horario
                  - generic [ref=f1e683]: schedule-blocks:create
        - region "Especies" [ref=f1e684]:
          - generic [ref=f1e685]:
            - heading "Especies" [level=3] [ref=f1e686]
            - generic [ref=f1e687]: 4 permisos
          - list [ref=f1e688]:
            - listitem [ref=f1e689]:
              - generic [ref=f1e690] [cursor=pointer]:
                - checkbox "Activar e inactivar especies" [ref=f1e691]
                - generic [ref=f1e692]:
                  - strong [ref=f1e693]: Activar e inactivar especies
                  - generic [ref=f1e694]: species:change-status
            - listitem [ref=f1e695]:
              - generic [ref=f1e696] [cursor=pointer]:
                - checkbox "Actualizar especies" [ref=f1e697]
                - generic [ref=f1e698]:
                  - strong [ref=f1e699]: Actualizar especies
                  - generic [ref=f1e700]: species:update
            - listitem [ref=f1e701]:
              - generic [ref=f1e702] [cursor=pointer]:
                - checkbox "Consultar especies" [checked] [ref=f1e703]
                - generic [ref=f1e704]:
                  - strong [ref=f1e705]: Consultar especies
                  - generic [ref=f1e706]: species:read
            - listitem [ref=f1e707]:
              - generic [ref=f1e708] [cursor=pointer]:
                - checkbox "Registrar especies" [ref=f1e709]
                - generic [ref=f1e710]:
                  - strong [ref=f1e711]: Registrar especies
                  - generic [ref=f1e712]: species:create
        - region "Proveedores" [ref=f1e713]:
          - generic [ref=f1e714]:
            - heading "Proveedores" [level=3] [ref=f1e715]
            - generic [ref=f1e716]: 4 permisos
          - list [ref=f1e717]:
            - listitem [ref=f1e718]:
              - generic [ref=f1e719] [cursor=pointer]:
                - checkbox "Actualizar proveedores" [ref=f1e720]
                - generic [ref=f1e721]:
                  - strong [ref=f1e722]: Actualizar proveedores
                  - generic [ref=f1e723]: suppliers:update
            - listitem [ref=f1e724]:
              - generic [ref=f1e725] [cursor=pointer]:
                - checkbox "Consultar proveedores" [ref=f1e726]
                - generic [ref=f1e727]:
                  - strong [ref=f1e728]: Consultar proveedores
                  - generic [ref=f1e729]: suppliers:read
            - listitem [ref=f1e730]:
              - generic [ref=f1e731] [cursor=pointer]:
                - checkbox "Desactivar proveedores" [ref=f1e732]
                - generic [ref=f1e733]:
                  - strong [ref=f1e734]: Desactivar proveedores
                  - generic [ref=f1e735]: suppliers:deactivate
            - listitem [ref=f1e736]:
              - generic [ref=f1e737] [cursor=pointer]:
                - checkbox "Registrar proveedores" [ref=f1e738]
                - generic [ref=f1e739]:
                  - strong [ref=f1e740]: Registrar proveedores
                  - generic [ref=f1e741]: suppliers:create
        - region "Insumos utilizados" [ref=f1e742]:
          - generic [ref=f1e743]:
            - heading "Insumos utilizados" [level=3] [ref=f1e744]
            - generic [ref=f1e745]: 2 permisos
          - list [ref=f1e746]:
            - listitem [ref=f1e747]:
              - generic [ref=f1e748] [cursor=pointer]:
                - checkbox "Registrar insumos utilizados" [ref=f1e749]
                - generic [ref=f1e750]:
                  - strong [ref=f1e751]: Registrar insumos utilizados
                  - generic [ref=f1e752]: supplies-used:create
            - listitem [ref=f1e753]:
              - generic [ref=f1e754] [cursor=pointer]:
                - checkbox "Retirar insumos del listado" [ref=f1e755]
                - generic [ref=f1e756]:
                  - strong [ref=f1e757]: Retirar insumos del listado
                  - generic [ref=f1e758]: supplies-used:remove
        - region "Usuarios" [ref=f1e759]:
          - generic [ref=f1e760]:
            - heading "Usuarios" [level=3] [ref=f1e761]
            - generic [ref=f1e762]: 6 permisos
          - list [ref=f1e763]:
            - listitem [ref=f1e764]:
              - generic [ref=f1e765] [cursor=pointer]:
                - checkbox "Activar e inactivar cuentas" [ref=f1e766]
                - generic [ref=f1e767]:
                  - strong [ref=f1e768]: Activar e inactivar cuentas
                  - generic [ref=f1e769]: users:change-status
            - listitem [ref=f1e770]:
              - generic [ref=f1e771] [cursor=pointer]:
                - checkbox "Actualizar datos de usuario" [ref=f1e772]
                - generic [ref=f1e773]:
                  - strong [ref=f1e774]: Actualizar datos de usuario
                  - generic [ref=f1e775]: users:update
            - listitem [ref=f1e776]:
              - generic [ref=f1e777] [cursor=pointer]:
                - checkbox "Asignar y quitar roles" [ref=f1e778]
                - generic [ref=f1e779]:
                  - strong [ref=f1e780]: Asignar y quitar roles
                  - generic [ref=f1e781]: users:assign-roles
            - listitem [ref=f1e782]:
              - generic [ref=f1e783] [cursor=pointer]:
                - checkbox "Consultar usuarios" [ref=f1e784]
                - generic [ref=f1e785]:
                  - strong [ref=f1e786]: Consultar usuarios
                  - generic [ref=f1e787]: users:read
            - listitem [ref=f1e788]:
              - generic [ref=f1e789] [cursor=pointer]:
                - checkbox "Dar de baja usuarios" [ref=f1e790]
                - generic [ref=f1e791]:
                  - strong [ref=f1e792]: Dar de baja usuarios
                  - generic [ref=f1e793]: users:deactivate
            - listitem [ref=f1e794]:
              - generic [ref=f1e795] [cursor=pointer]:
                - checkbox "Registrar usuarios" [ref=f1e796]
                - generic [ref=f1e797]:
                  - strong [ref=f1e798]: Registrar usuarios
                  - generic [ref=f1e799]: users:create
        - region "Vacunaciones" [ref=f1e800]:
          - generic [ref=f1e801]:
            - heading "Vacunaciones" [level=3] [ref=f1e802]
            - generic [ref=f1e803]: 4 permisos
          - list [ref=f1e804]:
            - listitem [ref=f1e805]:
              - generic [ref=f1e806] [cursor=pointer]:
                - checkbox "Anular vacunaciones" [ref=f1e807]
                - generic [ref=f1e808]:
                  - strong [ref=f1e809]: Anular vacunaciones
                  - generic [ref=f1e810]: vaccinations:void
            - listitem [ref=f1e811]:
              - generic [ref=f1e812] [cursor=pointer]:
                - checkbox "Consultar vacunaciones" [ref=f1e813]
                - generic [ref=f1e814]:
                  - strong [ref=f1e815]: Consultar vacunaciones
                  - generic [ref=f1e816]: vaccinations:read
            - listitem [ref=f1e817]:
              - generic [ref=f1e818] [cursor=pointer]:
                - checkbox "Editar vacunaciones" [ref=f1e819]
                - generic [ref=f1e820]:
                  - strong [ref=f1e821]: Editar vacunaciones
                  - generic [ref=f1e822]: vaccinations:update
            - listitem [ref=f1e823]:
              - generic [ref=f1e824] [cursor=pointer]:
                - checkbox "Registrar vacunaciones" [ref=f1e825]
                - generic [ref=f1e826]:
                  - strong [ref=f1e827]: Registrar vacunaciones
                  - generic [ref=f1e828]: vaccinations:create
        - region "Horarios de atención" [ref=f1e829]:
          - generic [ref=f1e830]:
            - heading "Horarios de atención" [level=3] [ref=f1e831]
            - generic [ref=f1e832]: 2 permisos
          - list [ref=f1e833]:
            - listitem [ref=f1e834]:
              - generic [ref=f1e835] [cursor=pointer]:
                - checkbox "Consultar horarios base de atención" [checked] [ref=f1e836]
                - generic [ref=f1e837]:
                  - strong [ref=f1e838]: Consultar horarios base de atención
                  - generic [ref=f1e839]: work-schedules:read
            - listitem [ref=f1e840]:
              - generic [ref=f1e841] [cursor=pointer]:
                - checkbox "Definir horarios base de atención" [ref=f1e842]
                - generic [ref=f1e843]:
                  - strong [ref=f1e844]: Definir horarios base de atención
                  - generic [ref=f1e845]: work-schedules:manage
      - generic [ref=f1e846]:
        - button "Descartar cambios" [disabled] [ref=f1e847]
        - button "Guardar" [disabled] [ref=f1e848]
```

# Test source

```ts
  404 |   await searchBreeds(page, BREEDS.inactive);
  405 |   const inactiveRow = await breedRow(page, BREEDS.inactive);
  406 |   await expect(inactiveRow.getByRole('button', { name: `Activar ${BREEDS.inactive}`, exact: true })).toBeVisible();
  407 |   await expect(inactiveRow.getByRole('button', { name: `Inactivar ${BREEDS.inactive}`, exact: true })).toHaveCount(0);
  408 | 
  409 |   for (const role of [USERS.receptionist, USERS.technician]) {
  410 |     await login(page, role);
  411 |     await openCatalog(page, 'breeds');
  412 |     await searchBreeds(page, BREEDS.active);
  413 |     const readOnlyRow = await breedRow(page, BREEDS.active);
  414 |     await expect(readOnlyRow.getByRole('button', { name: `Inactivar ${BREEDS.active}`, exact: true })).toHaveCount(0);
  415 |     await expect(readOnlyRow.getByRole('button', { name: `Activar ${BREEDS.active}`, exact: true })).toHaveCount(0);
  416 |     const roleToken = await apiLogin(role);
  417 |     const response = await apiRequest(`/pets/breeds/${active.id}/inactivate`, roleToken, { method: 'PATCH' });
  418 |     expect(response.status).toBe(403);
  419 |   }
  420 | 
  421 |   const redundantInactive = await apiRequest(`/pets/breeds/${inactive.id}/inactivate`, vetToken, { method: 'PATCH' });
  422 |   expect.soft([400, 409], 'La API debería rechazar la transición redundante').toContain(redundantInactive.status);
  423 |   const redundantActive = await apiRequest(`/pets/breeds/${active.id}/activate`, vetToken, { method: 'PATCH' });
  424 |   expect.soft([400, 409], 'La API debería rechazar la transición redundante').toContain(redundantActive.status);
  425 | });
  426 | 
  427 | test('CP-210 Cancelar el cambio de estado de una raza no modifica el estado', async ({ page }) => {
  428 |   const vetToken = await tokenFor(USERS.veterinarian);
  429 |   const active = await findBreed(BREEDS.active, vetToken);
  430 |   const inactive = await findBreed(BREEDS.inactive, vetToken);
  431 |   await login(page, USERS.veterinarian);
  432 |   await openCatalog(page, 'breeds');
  433 | 
  434 |   await searchBreeds(page, BREEDS.active);
  435 |   await page.getByRole('button', { name: `Inactivar ${BREEDS.active}`, exact: true }).click();
  436 |   const confirm = page.getByRole('alertdialog');
  437 |   await expect(confirm).toContainText(BREEDS.active);
  438 |   await expect.soft(confirm.getByRole('button', { name: 'Cancelar', exact: true })).toBeVisible();
  439 |   await confirm.getByRole('button', { name: 'Cancelar', exact: true }).click();
  440 |   await expect(confirm).toHaveCount(0);
  441 |   await expect((await breedRow(page, BREEDS.active))).toContainText('Activa');
  442 | 
  443 |   await openCatalog(page, 'breeds');
  444 |   await searchBreeds(page, BREEDS.inactive);
  445 |   await expect((await breedRow(page, BREEDS.inactive))).toBeVisible();
  446 |   await page.getByRole('button', { name: `Activar ${BREEDS.inactive}`, exact: true }).click();
  447 |   await expect.soft(confirm.getByRole('button', { name: 'Cancelar', exact: true })).toBeVisible();
  448 |   await confirm.getByRole('button', { name: 'Cancelar', exact: true }).click();
  449 |   await expect(confirm).toHaveCount(0);
  450 |   await expect((await breedRow(page, BREEDS.inactive))).toContainText('Inactiva');
  451 |   await expect(toast(page)).not.toContainText('Raza activada correctamente');
  452 | 
  453 |   expect((await findBreed(BREEDS.active, vetToken)).isActive).toBe(active.isActive);
  454 |   expect((await findBreed(BREEDS.inactive, vetToken)).isActive).toBe(inactive.isActive);
  455 | });
  456 | 
  457 | test('CP-222 La cédula del usuario no se modifica desde la UI ni desde la API', async ({ page }) => {
  458 |   const adminToken = await apiLogin(USERS.admin);
  459 |   const user = await findUser(IDENTIFICATION.carlos, adminToken);
  460 |   await login(page, USERS.admin);
  461 |   await searchUser(page, IDENTIFICATION.carlos, 'Carlos Pérez');
  462 |   await page.getByRole('button', { name: 'Editar a Carlos Pérez' }).click();
  463 |   const dialog = page.getByRole('dialog', { name: 'Editar usuario' });
  464 |   const cedula = dialog.getByLabel('Cédula');
  465 |   await expect(cedula).toBeDisabled();
  466 |   await expect(cedula).toHaveValue(IDENTIFICATION.carlos);
  467 |   await dialog.getByRole('button', { name: 'Cerrar' }).click();
  468 | 
  469 |   const response = await apiRequest<User>(`/users/${user.id}`, adminToken, {
  470 |     method: 'PATCH',
  471 |     body: JSON.stringify({
  472 |       identification: '1105999998',
  473 |       firstName: user.firstName,
  474 |       lastName: user.lastName,
  475 |       email: user.email,
  476 |       phone: user.phone,
  477 |     }),
  478 |   });
  479 |   expect(response.status).toBe(200);
  480 |   const after = await findUser(IDENTIFICATION.carlos, adminToken);
  481 |   expect(after.identification).toBe(IDENTIFICATION.carlos);
  482 | });
  483 | 
  484 | test('CP-223 Cancelar la edición de un usuario conserva los datos anteriores', async ({ page }) => {
  485 |   await login(page, USERS.admin);
  486 |   await searchUser(page, IDENTIFICATION.carlos, 'Carlos Pérez');
  487 |   await page.getByRole('button', { name: 'Editar a Carlos Pérez' }).click();
  488 |   const dialog = page.getByRole('dialog', { name: 'Editar usuario' });
  489 |   const phone = dialog.getByLabel('Teléfono');
  490 |   const originalPhone = await phone.inputValue();
  491 |   await phone.fill('0998888888');
  492 |   await dialog.getByRole('button', { name: 'Cancelar' }).click();
  493 |   await page.getByRole('button', { name: 'Editar a Carlos Pérez' }).click();
  494 |   await expect(dialog.getByLabel('Teléfono')).toHaveValue(originalPhone);
  495 |   await expect(toast(page)).not.toContainText('Datos actualizados correctamente');
  496 | });
  497 | 
  498 | test('CP-227 El permiso Registrar cliente se puede quitar y restaurar desde la UI', async ({ page }) => {
  499 |   const adminToken = await apiLogin(USERS.admin);
  500 |   await setRolePermission('receptionist', 'clients:create', false, adminToken);
  501 |   await login(page, USERS.admin);
  502 |   await selectRole(page, 'Recepcionista');
  503 |   await expect.soft(page.getByRole('checkbox', { name: 'Registrar cliente', exact: true })).toBeVisible();
> 504 |   await page.getByRole('checkbox', { name: 'Registrar clientes', exact: true }).check();
      |                                                                                 ^ Error: locator.check: Test timeout of 120000ms exceeded.
  505 |   await page.getByRole('button', { name: 'Guardar' }).click();
  506 |   await expect(toast(page)).toContainText('Permisos del rol actualizados correctamente');
  507 | 
  508 |   await login(page, USERS.receptionist);
  509 |   await page.goto('/clients');
  510 |   await expect.soft(page.getByRole('link', { name: 'Registrar cliente', exact: true })).toBeVisible();
  511 |   await expect(page.getByRole('link', { name: 'Nuevo cliente' })).toBeVisible();
  512 | });
  513 | 
  514 | test('CP-228 El permiso Consultar historia clínica se puede revocar desde la UI', async ({ page }) => {
  515 |   const adminToken = await apiLogin(USERS.admin);
  516 |   await setRolePermission('cashier', 'medical-history:read', true, adminToken);
  517 |   await login(page, USERS.admin);
  518 |   await selectRole(page, 'Cajero');
  519 |   await expect.soft(page.getByRole('checkbox', { name: 'Consultar historia clínica', exact: true })).toBeVisible();
  520 |   await page.getByRole('checkbox', { name: 'Ver historial clínico', exact: true }).uncheck();
  521 |   await page.getByRole('button', { name: 'Guardar' }).click();
  522 |   await expect(toast(page)).toContainText('Permisos del rol actualizados correctamente');
  523 | 
  524 |   await login(page, USERS.cashier);
  525 |   await expect(page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: /historial|historia clínica/i })).toHaveCount(0);
  526 |   await expect.soft(page.getByRole('button', { name: /Buscar historial/ })).toHaveCount(0);
  527 | });
  528 | 
  529 | test('CP-229 Al revocar permisos con sesión abierta se bloquea el acceso inmediato (parcial: sin módulo de historial clínico)', async ({ page }) => {
  530 |   const adminToken = await apiLogin(USERS.admin);
  531 |   await setRolePermission('cashier', 'medical-history:read', true, adminToken);
  532 |   await login(page, USERS.cashier);
  533 |   const cashierToken = await apiLogin(USERS.cashier);
  534 |   const granted = await apiGet<{ user: { permissions: string[] } }>('/auth/me', cashierToken);
  535 |   expect(granted.user.permissions).toContain('medical-history:read');
  536 | 
  537 |   await setRolePermission('cashier', 'medical-history:read', false, adminToken);
  538 |   const revoked = await apiGet<{ user: { permissions: string[] } }>('/auth/me', cashierToken);
  539 |   expect(revoked.user.permissions).not.toContain('medical-history:read');
  540 |   await expect.soft(page.getByRole('button', { name: /Buscar historial/ })).toHaveCount(0);
  541 |   const history = await apiRequest('/historias/2', cashierToken);
  542 |   expect.soft([403, 404], 'El módulo de historial clínico no existe en la API actual').toContain(history.status);
  543 | });
  544 | 
  545 | test('CP-233 El Cajero no ve Permisos por rol y el acceso directo se niega', async ({ page }) => {
  546 |   await login(page, USERS.cashier);
  547 |   await expect(page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: 'Permisos por rol' })).toHaveCount(0);
  548 |   await page.goto('/roles/permissions');
  549 |   await expectDenied(page);
  550 |   await expect(page.getByRole('button', { name: 'Guardar' })).toHaveCount(0);
  551 | });
  552 | 
  553 | test('CP-235 Salir sin guardar cambios de permisos muestra la advertencia', async ({ page }) => {
  554 |   await login(page, USERS.admin);
  555 |   await selectRole(page, 'Recepcionista');
  556 |   await page.getByRole('checkbox', { name: 'Registrar clientes', exact: true }).uncheck();
  557 |   await expect(page.getByText('Tienes cambios sin guardar', { exact: false })).toBeVisible();
  558 |   await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: 'Usuarios' }).click();
  559 |   const blocker = page.getByRole('alertdialog', { name: 'Cambios sin guardar' });
  560 |   await expect(blocker).toBeVisible();
  561 |   await expect(blocker).toContainText('Tiene cambios sin guardar. ¿Desea salir?');
  562 |   await blocker.getByRole('button', { name: 'Salir sin guardar' }).click();
  563 |   await expect(page).toHaveURL(/\/users/);
  564 | 
  565 |   await selectRole(page, 'Recepcionista');
  566 |   await expect(page.getByRole('checkbox', { name: 'Registrar clientes', exact: true })).toBeChecked();
  567 | });
  568 | 
  569 | test('CP-236 El Gerente no entra a Permisos por rol aunque conozca la URL', async ({ page }) => {
  570 |   await login(page, USERS.manager);
  571 |   await page.goto('/roles/permissions');
  572 |   await expectDenied(page);
  573 |   await expect(page.getByRole('button', { name: 'Guardar' })).toHaveCount(0);
  574 | });
  575 | 
  576 | test('CP-242 Un usuario dado de baja se abre solo para consulta', async ({ page }) => {
  577 |   await login(page, USERS.admin);
  578 |   await searchUser(page, IDENTIFICATION.luisRios, 'Luis Ríos');
  579 |   await page.getByRole('button', { name: 'Ver datos de Luis Ríos' }).click();
  580 |   const dialog = page.getByRole('dialog', { name: 'Datos del usuario' });
  581 |   await expect(dialog).toContainText('Este usuario fue dado de baja: sus datos se muestran solo para consulta.');
  582 |   const inputs = dialog.locator('input');
  583 |   const count = await inputs.count();
  584 |   expect(count).toBeGreaterThan(0);
  585 |   for (let index = 0; index < count; index += 1) {
  586 |     await expect(inputs.nth(index)).toBeDisabled();
  587 |   }
  588 |   await expect(dialog.getByRole('button', { name: 'Cerrar', exact: true }).last()).toBeVisible();
  589 |   await expect(dialog.getByRole('button', { name: 'Guardar' })).toHaveCount(0);
  590 | });
  591 | 
  592 | test('CP-244 Cancelar la baja de un usuario no modifica su estado', async ({ page }) => {
  593 |   const adminToken = await apiLogin(USERS.admin);
  594 |   const user = await findUser(IDENTIFICATION.luisTorresActive, adminToken);
  595 |   await login(page, USERS.admin);
  596 |   await searchUser(page, IDENTIFICATION.luisTorresActive, 'Luis Torres');
  597 |   const row = page.getByRole('row').filter({ hasText: IDENTIFICATION.luisTorresActive });
  598 |   await expect(row).toContainText('Luis Torres');
  599 |   await row.getByRole('button', { name: 'Dar de baja' }).click();
  600 |   const dialog = page.getByRole('dialog', { name: 'Dar de baja usuario' });
  601 |   await dialog.getByLabel('Motivo de la baja *').fill('Prueba cancelada QA');
  602 |   await dialog.getByRole('button', { name: 'Cancelar' }).click();
  603 |   await expect(toast(page)).not.toContainText('Usuario dado de baja correctamente');
  604 |   await expect(row).toContainText('Activo');
```