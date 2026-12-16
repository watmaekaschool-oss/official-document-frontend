export function getDashboardTabs(role) {
  const normalizedRole = String(role || '').trim();
  const isTeacher = normalizedRole === 'ครู';
  const isMaintenanceAdmin = /ผู้ดูแลระบบ/.test(normalizedRole);
  return [
    ...(!isTeacher && !isMaintenanceAdmin ? ['action'] : []),
    ...(!isMaintenanceAdmin ? ['inbox'] : []),
    'all',
    'acknowledged',
  ];
}

export function getActionLabel(role) {
  if (role === 'ธุรการ') return 'งานรอดำเนินการ';
  if (role === 'รองผู้อำนวยการ') return 'รอพิจารณา';
  return 'รอสั่งการ';
}

export function getAcknowledgedLabel(role) {
  return role === 'ครู' ? 'รับทราบแล้ว' : 'มีผู้รับทราบแล้ว';
}
