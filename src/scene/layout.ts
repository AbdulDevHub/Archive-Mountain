/** World layout constants shared by the camera, realms and cloud bands. */
export const REALM_SPACING = 160
/** Camera offset from a realm's origin. */
export const CAMERA_OFFSET = { y: 20, z: 64 }
export const LOOK_OFFSET = { y: 7, z: -24 }

export const realmY = (i: number) => i * REALM_SPACING
