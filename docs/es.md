# Comwatt

Gestor de energía solar Comwatt (Francia): producción, consumo e intercambio con la red, leídos desde la nube de Comwatt.

## Instalación

En Gladys, abra **Integraciones**, luego la tienda de integraciones externas, busque **Comwatt** y haga clic en **Instalar**.

## Configuración

Introduzca el **correo** y la **contraseña** de su cuenta Comwatt (go.comwatt.com) y use **Probar la conexión**. El intervalo de actualización es de 5 minutos por defecto (mínimo 1 minuto). Los datos vienen de la nube de Comwatt, por lo que se necesita conexión a Internet. El servicio solo está disponible en Francia. Usa la API web de go.comwatt.com, que no está documentada oficialmente y puede cambiar.

## Dispositivos

Abra **Descubrimiento** y añada su caja Comwatt. Expone cuatro sensores de potencia en vatios: producción solar, consumo de la casa, potencia inyectada a la red y potencia consumida de ella.

## Escenas y paneles

- **Disparador** _Excedente solar iniciado_: ahora se inyectan 50 W o más a la red. Variables: `production`, `consumption`, `injection`, `draw`.
- **Disparador** _Consumo de red iniciado_: la casa consume ahora 50 W o más de la red. Mismas variables.
- **Acción** _Actualizar datos de Comwatt_: lee la nube ahora y devuelve los cuatro valores como salidas.
- **Widget** _Energía solar_: producción, consumo, inyección y consumo de red en directo, indicadores de autonomía y autoconsumo, y un botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-comwatt/issues).
