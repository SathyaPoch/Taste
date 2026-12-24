import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import CropCatalog from '../CropCatalog.vue'
import { cropService } from '../../services/crops'

describe('CropCatalog', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('loads crops and filters the rendered catalog by search text', async () => {
    vi.spyOn(cropService, 'list').mockResolvedValue([
      {
        id: 'mango-1', name: 'Mango', price: 4, unit: 'kg', location: 'Kampot', quantity: 20,
        farmer: 'Dara', image: '/mango.jpg', description: 'Sweet mangoes',
      },
      {
        id: 'rice-1', name: 'Rice', price: 2, unit: 'kg', location: 'Takeo', quantity: 100,
        farmer: 'Sokha', image: '/rice.jpg', description: 'Local rice',
      },
    ])

    const wrapper = mount(CropCatalog, {
      global: { stubs: { RouterLink: { template: '<a><slot /></a>' } } },
    })
    await flushPromises()

    expect(wrapper.findAll('.product-card')).toHaveLength(2)
    expect(wrapper.text()).toContain('Mango')
    expect(wrapper.text()).toContain('Rice')

    await wrapper.get('[aria-label="Search crops"]').setValue('mang')

    expect(wrapper.findAll('.product-card')).toHaveLength(1)
    expect(wrapper.text()).toContain('Mango')
    expect(wrapper.text()).not.toContain('Rice')
  })
})
