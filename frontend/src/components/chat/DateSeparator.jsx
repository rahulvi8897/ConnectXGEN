import Box from '@mui/material/Box'
import Chip from '@mui/material/Chip'
import { formatDateSeparator } from '../../utils/formatters'

export default function DateSeparator({ date }) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', my: 1.5 }}>
      <Chip label={formatDateSeparator(date)} size="small" sx={{ bgcolor: 'background.paper' }} />
    </Box>
  )
}
