/**
 * Cart — basket icon with a count badge that opens the "Shopping Cart"
 * drawer. [measured] 002/149: badge "0" primary (top-right of the icon);
 * drawer anchored right, width fits content (24px padding + 200px
 * illustration), title 18px/600 + faded close icon, "Cart is Empty" 18px/600,
 * contained pill button "Go back to Shopping".
 * Plug a real cart in by replacing `CART_COUNT` / the empty state.
 */
import { useState } from 'react';
import { Badge, Box, Button, Drawer, IconButton, Stack, Typography } from '@mui/material';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { IconX, SolarIcon } from '@/icons';
import ImageSlot from '@/components/shared/ImageSlot';
import { useCustomizer } from '@/context/CustomizerContext';
import { HeaderIconButton } from './HeaderParts';

/** Demo value shown in the badge. */
const CART_COUNT = 0;

const Cart = () => {
  const { t } = useTranslation();
  const { state } = useCustomizer();
  const [open, setOpen] = useState(false);

  return (
    <>
      <HeaderIconButton aria-label="shopping cart" aria-expanded={open} onClick={() => setOpen(true)}>
        <Badge
          badgeContent={CART_COUNT}
          showZero
          color="primary"
          sx={{ '& .MuiBadge-badge': { height: 18, minWidth: 18, fontSize: '0.6875rem', fontWeight: 500, top: -2, right: -2 } }}
        >
          <SolarIcon icon="solar:cart-3-line-duotone" size={24} />
        </Badge>
      </HeaderIconButton>
      <Drawer anchor={state.direction === 'rtl' ? 'left' : 'right'} open={open} onClose={() => setOpen(false)}>
        <Box sx={{ px: '24px', pt: '27px', pb: '24px', minWidth: 248 }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: '18px' }}>
            <Typography sx={{ fontSize: '1.125rem', fontWeight: 600 }}>{t('Shopping Cart')}</Typography>
            <IconButton size="small" aria-label="close cart" onClick={() => setOpen(false)} sx={{ color: 'text.secondary', opacity: 0.4 }}>
              <IconX size={16} />
            </IconButton>
          </Stack>
          <Stack alignItems="center" spacing="18px">
            <ImageSlot id="shell.cart.empty" width={200} height={165} fit="contain" />
            <Typography sx={{ fontSize: '1.125rem', fontWeight: 600, pt: '8px' }}>{t('Cart is Empty')}</Typography>
            <Button
              component={Link}
              to="/apps/ecommerce/shop"
              variant="contained"
              onClick={() => setOpen(false)}
              sx={{ borderRadius: 18, height: 36, px: '16px' }}
            >
              {t('Go back to Shopping')}
            </Button>
          </Stack>
        </Box>
      </Drawer>
    </>
  );
};

export default Cart;
