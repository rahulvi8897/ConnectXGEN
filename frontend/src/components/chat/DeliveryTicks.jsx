import DoneIcon from '@mui/icons-material/Done'
import DoneAllIcon from '@mui/icons-material/DoneAll'

export default function DeliveryTicks({ status }) {
  if (!status) return null
  if (status === 'read') return <DoneAllIcon sx={{ fontSize: 16, color: '#53bdeb' }} />
  if (status === 'delivered') return <DoneAllIcon sx={{ fontSize: 16, color: 'rgba(255,255,255,0.75)' }} />
  return <DoneIcon sx={{ fontSize: 16, color: 'rgba(255,255,255,0.75)' }} />
}
