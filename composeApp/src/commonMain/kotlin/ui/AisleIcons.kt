package ui

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.addPathNodes
import androidx.compose.ui.unit.dp

// Icônes des rayons des courses : mêmes tracés que le web (components/Icon.tsx,
// viewBox 24, trait 1.9, bouts arrondis). Boucherie, crèmerie, boissons et bébé
// viennent de Hugeicons (MIT, voir THIRD_PARTY_NOTICES.md).
private val AISLE_PATHS = mapOf(
    "fruits-legumes" to "M5 19c0-8 6-14 14-14 0 8-6 14-14 14z M5 19l8-8",
    "boulangerie" to "M6 10a4 4 0 0 1 1-7h10a4 4 0 0 1 1 7v9a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1z",
    "boucherie" to "M17 16C19.76 16 22 13.76 22 11C22 9.87 21.62 8.83 21 7.99C18.87 5.17 16 4 12 4C8 4 2 6.86 2 10.5C2 11.88 3.11 13 4.5 13H8C9.32 12.96 12 13.5 14.23 15.16C15.02 15.69 15.97 16 17 16ZM2 10.5V11C2 13.82 2 15.24 2.87 16.12C3.75 17 5.17 17 8 17C9.32 16.96 12 17.5 14.23 19.16C15.02 19.69 15.97 20 17 20C19.76 20 22 17.76 22 15V11M18.5 11C18.5 11.82 17.82 12.5 17 12.5C16.17 12.5 15.5 11.82 15.5 11C15.5 10.17 16.17 9.5 17 9.5C17.82 9.5 18.5 10.17 18.5 11Z",
    "cremerie" to "M14.72 5C15.63 5 16.36 4.32 16.36 3.5C16.36 2.67 15.63 2 14.72 2H9.27C8.36 2 7.63 2.67 7.63 3.5C7.63 4.32 8.36 5 9.27 5M15.24 4.92C16.86 7.89 18 10.37 18 13.77V18C18 21.30 17.24 22 13.63 22H10.36C6.75 22 6 21.30 6 18V13.77C6 10.37 7.10 7.88 8.72 4.91M6 12C6.57 12.5 8.09 12.47 8.98 12.27C9.60 12.14 10.27 12.30 10.69 12.76L11.52 13.66C11.99 14.18 12.71 14.43 13.42 14.31L14.46 14.14C15.04 14.05 15.61 14.29 16.00 14.70C17.22 16 18 16 18 16",
    "epicerie" to "M7 4h10v3H7z M6 7h12v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z M9 13h6",
    "surgeles" to "M12 3v18M4 7.5l16 9M4 16.5l16-9",
    "boissons" to "M12 7V4.34C12 2.16 12.37 1.63 14.49 2.22L18 3.21M6 7L7.13 18.16C7.31 19.83 7.39 20.67 7.96 21.18C9.14 22.22 14.74 22.31 16.03 21.18C16.60 20.67 16.68 19.83 16.86 18.16L18 7M5 7H19M7 12H17M7 16H17",
    "bebe-hygiene" to "M17 10.49C17 10.49 18 12.99 18 16.24C18 17.42 17.87 18.49 17.70 19.38C17.49 20.51 17.39 21.07 16.83 21.53C16.27 21.99 15.61 21.99 14.29 21.99H9.70C8.38 21.99 7.72 21.99 7.16 21.53C6.60 21.07 6.50 20.51 6.29 19.38C6.12 18.49 6 17.42 6 16.24C6 12.99 7 10.49 7 10.49M7.00 10.51H17.00C17.14 9.69 16.92 8.12 14.96 7.49C14.49 7.35 13.95 7.07 13.70 6.61C13.48 6.20 13.38 5.64 13.71 5.02C14.31 3.88 13.73 2.48 12.48 2.08C12.32 2.03 12.16 2.00 12.00 2.00C11.82 1.99 11.65 2.03 11.48 2.08C10.23 2.48 9.65 3.88 10.25 5.02C10.58 5.64 10.47 6.20 10.26 6.61C10.02 7.06 9.50 7.46 9.02 7.61C7.67 8.04 6.73 9.06 7.00 10.51ZM15 13.99H17.5M15 17.99H17.5",
    "maison" to "M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z",
)

private val cache = HashMap<String, ImageVector>()

/** Icône d'un rayon, ou null s'il n'a pas de dessin (« Autres »). */
internal fun aisleIcon(aisle: String): ImageVector? {
    val path = AISLE_PATHS[aisle] ?: return null
    return cache.getOrPut(aisle) {
        ImageVector.Builder(name = "aisle_$aisle", defaultWidth = 24.dp, defaultHeight = 24.dp, viewportWidth = 24f, viewportHeight = 24f)
            .addPath(
                pathData = addPathNodes(path),
                fill = null,
                stroke = SolidColor(Color.Black),
                strokeLineWidth = 1.9f,
                strokeLineCap = StrokeCap.Round,
                strokeLineJoin = StrokeJoin.Round,
            )
            .build()
    }
}
