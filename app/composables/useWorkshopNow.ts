/**
 * The moment by which the workshop's banner and page decide what they say
 * (23.12.2026). Taken on the server and carried in the payload, or a page
 * rendered just before midnight would hydrate with other words; taken again
 * in the browser once mounted and on every page opened there, or a tab left
 * open overnight would still say „Heute um 19:00 Uhr" the day after.
 */
export function useWorkshopNow(): ComputedRef<Date> {
  const now = useState('workshop-now', () => Date.now())
  const route = useRoute()
  const refresh = () => {
    now.value = Date.now()
  }
  onMounted(refresh)
  watch(() => route.path, refresh)
  return computed(() => new Date(now.value))
}
