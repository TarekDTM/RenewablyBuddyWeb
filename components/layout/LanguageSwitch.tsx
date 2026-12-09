'use client'

import { Button } from '@chakra-ui/react'
import { LuLanguages } from 'react-icons/lu'
import { useI18n } from '../../i18n/I18nProvider'
import { useSwitchLocale } from '../../i18n/navigation'

/** One button that switches between English and Arabic. */
export default function LanguageSwitch({ size = 'sm' }: { size?: 'xs' | 'sm' | 'md' }) {
  const { locale, t } = useI18n()
  const switchLocale = useSwitchLocale()
  const other = locale === 'ar' ? 'en' : 'ar'
  return (
    <Button
      size={size}
      variant="ghost"
      aria-label={t.language.label}
      lang={other}
      onClick={() => switchLocale(other)}
    >
      <LuLanguages /> {t.language[other]}
    </Button>
  )
}
