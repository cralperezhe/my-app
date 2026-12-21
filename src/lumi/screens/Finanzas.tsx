import { ScrollView } from 'react-native'
import PillTabs from '../components/PillTabs'
import FinanzasResumen from './finanzas/Resumen'
import FinanzasGastos from './finanzas/Gastos'
import FinanzasPresupuestos from './finanzas/Presupuestos'
import FinanzasDeudas from './finanzas/Deudas'

const SUBTABS = ['Resumen', 'Gastos', 'Presupuestos', 'Deudas']

/** Pantalla Finanzas: barra de secciones liquid glass + contenido. */
export default function Finanzas({
    section,
    onSection,
}: {
    section: string
    onSection: (s: string) => void
}) {
    return (
        <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ paddingTop: 16, gap: 14 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
        >
            <PillTabs tabs={SUBTABS} value={section} onChange={onSection} />
            {section === 'Resumen' && <FinanzasResumen />}
            {section === 'Gastos' && <FinanzasGastos />}
            {section === 'Presupuestos' && <FinanzasPresupuestos />}
            {section === 'Deudas' && <FinanzasDeudas />}
        </ScrollView>
    )
}
