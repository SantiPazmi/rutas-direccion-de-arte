/* =====================================================================
   CALENDARIO DE LAS RUTAS · el único lugar que hay que cambiar
   - PRIMERA_CLASE: fecha de la Ruta 1, como 'AAAA-MM-DD'. Con null, todas
     las rutas quedan abiertas y sin fechas.
   - DIAS_DE_CLASE: días de la semana con clase (1 = lunes … 7 = domingo).
   - FERIADOS: días sin clase; la ruta pasa al siguiente día de clase.
   - FECHAS_FIJAS: si una ruta cae en otra fecha, se fija aquí, por ejemplo
     { 24: '2027-01-20' }. Las rutas siguientes continúan desde esa fecha.
   Cada ruta se abre a las 00:00 (hora de Ecuador) dos clases antes, así
   siempre están abiertas las rutas de las dos próximas clases.
   ===================================================================== */
window.RUTAS_CALENDARIO = {
  PRIMERA_CLASE: '2026-10-05',   // lunes 5 de octubre de 2026, inicio de clases (calendario UTE 2026-2, estudiantes antiguos)
  DIAS_DE_CLASE: [1, 2, 3],
  HORARIO: { 1: '11:00–13:00', 2: '9:00–11:00', 3: '14:00–16:00' },
  // Por pedido del profesor (21 dic 2026): los feriados sueltos no se saltan; solo las vacaciones de
  // fin de año (calendario UTE 2026-2: 21 al 30 de diciembre; se vuelve el lunes 4 de enero).
  FERIADOS: ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-28', '2026-12-29', '2026-12-30'],
  FECHAS_FIJAS: {}
};
