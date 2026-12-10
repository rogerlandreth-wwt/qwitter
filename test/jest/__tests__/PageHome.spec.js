import { mount, createLocalVue } from '@vue/test-utils'
import PageHome from 'src/pages/PageHome.vue'
import Quasar, { Dialog, Notify } from 'quasar'
import * as All from 'quasar'

// Mock Firebase
jest.mock('src/boot/firebase')
import db, {
  mockCollection,
  mockDoc,
  mockAdd,
  mockUpdate,
  mockDelete,
  mockGet,
  mockOrderBy,
  mockLimit,
  mockOnSnapshot
} from '../__mocks__/firebase'

// Mock date-fns
jest.mock('date-fns', () => ({
  formatDistance: jest.fn((date) => '2 hours ago')
}))

const components = Object.keys(All).reduce((object, key) => {
  const val = All[key]
  if (val && val.component && val.component.name != null) {
    object[key] = val
  }
  return object
}, {})

describe('PageHome.vue', () => {
  let wrapper
  let localVue

  beforeEach(() => {
    localVue = createLocalVue()
    localVue.use(Quasar, {
      components,
      plugins: { Dialog, Notify }
    })

    // Reset all mocks
    jest.clearAllMocks()

    // Setup default mock implementations
    mockGet.mockResolvedValue({
      empty: false,
      docs: [
        {
          id: 'qweet1',
          data: () => ({ content: 'Test qweet 1', date: Date.now(), liked: false })
        }
      ]
    })

    mockOnSnapshot.mockImplementation((callback) => {
      // Return unsubscribe function
      return jest.fn()
    })

    mockAdd.mockResolvedValue({ id: 'new-qweet-id' })
    mockUpdate.mockResolvedValue()
    mockDelete.mockResolvedValue()
  })

  afterEach(() => {
    if (wrapper) {
      wrapper.destroy()
    }
  })

  describe('Component Initialization', () => {
    test('renders correctly', () => {
      wrapper = mount(PageHome, { localVue })
      expect(wrapper.exists()).toBe(true)
    })

    test('initializes with empty qweets array', () => {
      wrapper = mount(PageHome, { localVue })
      expect(wrapper.vm.qweets).toEqual([])
    })

    test('initializes with empty newQweetContent', () => {
      wrapper = mount(PageHome, { localVue })
      expect(wrapper.vm.newQweetContent).toBe('')
    })

    test('loads initial qweets on mount', async () => {
      wrapper = mount(PageHome, { localVue })
      await wrapper.vm.$nextTick()
      
      expect(mockCollection).toHaveBeenCalledWith('qweets')
      expect(mockOrderBy).toHaveBeenCalledWith('date', 'desc')
      expect(mockLimit).toHaveBeenCalled()
    })
  })

  describe('addNewQweet()', () => {
    beforeEach(() => {
      wrapper = mount(PageHome, { localVue })
    })

    test('adds a new qweet with valid content', async () => {
      wrapper.vm.newQweetContent = 'This is a test qweet'
      await wrapper.vm.addNewQweet()

      expect(mockAdd).toHaveBeenCalledWith(
        expect.objectContaining({
          content: 'This is a test qweet',
          liked: false
        })
      )
    })

    test('trims whitespace from content', async () => {
      wrapper.vm.newQweetContent = '  Test with spaces  '
      await wrapper.vm.addNewQweet()

      expect(mockAdd).toHaveBeenCalledWith(
        expect.objectContaining({
          content: 'Test with spaces'
        })
      )
    })

    test('does not add qweet with empty content', async () => {
      wrapper.vm.newQweetContent = ''
      await wrapper.vm.addNewQweet()

      expect(mockAdd).not.toHaveBeenCalled()
    })

    test('does not add qweet with only whitespace', async () => {
      wrapper.vm.newQweetContent = '   '
      await wrapper.vm.addNewQweet()

      expect(mockAdd).not.toHaveBeenCalled()
    })

    test('does not add qweet exceeding 280 characters', async () => {
      wrapper.vm.newQweetContent = 'a'.repeat(281)
      await wrapper.vm.addNewQweet()

      expect(mockAdd).not.toHaveBeenCalled()
    })

    test('clears input after successful add', async () => {
      wrapper.vm.newQweetContent = 'Test qweet'
      await wrapper.vm.addNewQweet()
      await wrapper.vm.$nextTick()

      expect(wrapper.vm.newQweetContent).toBe('')
    })

    test('adds qweet to local array on success', async () => {
      mockAdd.mockResolvedValue({ id: 'new-id-123' })
      wrapper.vm.newQweetContent = 'Test qweet'
      
      await wrapper.vm.addNewQweet()
      await wrapper.vm.$nextTick()

      expect(wrapper.vm.qweets.length).toBeGreaterThan(0)
      expect(wrapper.vm.qweets[0].content).toBe('Test qweet')
      expect(wrapper.vm.qweets[0].id).toBe('new-id-123')
    })

    test('handles Firebase error gracefully', async () => {
      mockAdd.mockRejectedValue(new Error('Firebase error'))
      wrapper.vm.newQweetContent = 'Test qweet'

      await wrapper.vm.addNewQweet()
      await wrapper.vm.$nextTick()

      // Should not crash and should clear input
      expect(wrapper.vm.newQweetContent).toBe('')
    })
  })

  describe('deleteQweet()', () => {
    beforeEach(() => {
      wrapper = mount(PageHome, { localVue })
      wrapper.vm.qweets = [
        { id: 'qweet1', content: 'Test 1', date: Date.now(), liked: false },
        { id: 'qweet2', content: 'Test 2', date: Date.now(), liked: false }
      ]
    })

    test('does not delete with invalid qweet object', async () => {
      await wrapper.vm.deleteQweet(null)
      expect(mockDelete).not.toHaveBeenCalled()
    })

    test('does not delete with qweet missing id', async () => {
      await wrapper.vm.deleteQweet({ content: 'Test' })
      expect(mockDelete).not.toHaveBeenCalled()
    })

    test('shows confirmation dialog before deleting', async () => {
      const dialogSpy = jest.spyOn(wrapper.vm.$q, 'dialog')
      
      await wrapper.vm.deleteQweet({ id: 'qweet1', content: 'Test' })
      
      expect(dialogSpy).toHaveBeenCalled()
    })

    test('deletes qweet after confirmation', async () => {
      // Mock dialog to auto-confirm
      jest.spyOn(wrapper.vm.$q, 'dialog').mockReturnValue({
        onOk: (callback) => {
          callback()
          return { onCancel: jest.fn() }
        }
      })

      await wrapper.vm.deleteQweet({ id: 'qweet1', content: 'Test' })
      await wrapper.vm.$nextTick()

      expect(mockDoc).toHaveBeenCalledWith('qweet1')
      expect(mockDelete).toHaveBeenCalled()
    })

    test('removes qweet from local array after successful delete', async () => {
      jest.spyOn(wrapper.vm.$q, 'dialog').mockReturnValue({
        onOk: (callback) => {
          callback()
          return { onCancel: jest.fn() }
        }
      })

      const initialLength = wrapper.vm.qweets.length
      await wrapper.vm.deleteQweet(wrapper.vm.qweets[0])
      await wrapper.vm.$nextTick()

      expect(wrapper.vm.qweets.length).toBe(initialLength - 1)
      expect(wrapper.vm.qweets.find(q => q.id === 'qweet1')).toBeUndefined()
    })

    test('handles Firebase error gracefully', async () => {
      mockDelete.mockRejectedValue(new Error('Firebase error'))
      
      jest.spyOn(wrapper.vm.$q, 'dialog').mockReturnValue({
        onOk: (callback) => {
          callback()
          return { onCancel: jest.fn() }
        }
      })

      const initialLength = wrapper.vm.qweets.length
      await wrapper.vm.deleteQweet(wrapper.vm.qweets[0])
      await wrapper.vm.$nextTick()

      // Should not remove from local array on error
      expect(wrapper.vm.qweets.length).toBe(initialLength)
    })
  })

  describe('toggleLiked()', () => {
    beforeEach(() => {
      wrapper = mount(PageHome, { localVue })
      wrapper.vm.qweets = [
        { id: 'qweet1', content: 'Test 1', date: Date.now(), liked: false },
        { id: 'qweet2', content: 'Test 2', date: Date.now(), liked: true }
      ]
    })

    test('does not toggle with invalid qweet object', async () => {
      await wrapper.vm.toggleLiked(null)
      expect(mockUpdate).not.toHaveBeenCalled()
    })

    test('does not toggle with qweet missing id', async () => {
      await wrapper.vm.toggleLiked({ content: 'Test' })
      expect(mockUpdate).not.toHaveBeenCalled()
    })

    test('toggles liked status from false to true', async () => {
      await wrapper.vm.toggleLiked(wrapper.vm.qweets[0])
      await wrapper.vm.$nextTick()

      expect(mockDoc).toHaveBeenCalledWith('qweet1')
      expect(mockUpdate).toHaveBeenCalledWith({ liked: true })
    })

    test('toggles liked status from true to false', async () => {
      await wrapper.vm.toggleLiked(wrapper.vm.qweets[1])
      await wrapper.vm.$nextTick()

      expect(mockDoc).toHaveBeenCalledWith('qweet2')
      expect(mockUpdate).toHaveBeenCalledWith({ liked: false })
    })

    test('updates local array optimistically', async () => {
      const qweet = wrapper.vm.qweets[0]
      const originalLiked = qweet.liked

      await wrapper.vm.toggleLiked(qweet)

      // Should update immediately (optimistic)
      expect(wrapper.vm.qweets[0].liked).toBe(!originalLiked)
    })

    test('reverts optimistic update on Firebase error', async () => {
      mockUpdate.mockRejectedValue(new Error('Firebase error'))
      
      const qweet = wrapper.vm.qweets[0]
      const originalLiked = qweet.liked

      await wrapper.vm.toggleLiked(qweet)
      await wrapper.vm.$nextTick()

      // Should revert to original state
      expect(wrapper.vm.qweets[0].liked).toBe(originalLiked)
    })

    test('handles qweet not found in local array', async () => {
      const nonExistentQweet = { id: 'nonexistent', content: 'Test', liked: false }
      
      await wrapper.vm.toggleLiked(nonExistentQweet)
      
      expect(mockUpdate).not.toHaveBeenCalled()
    })
  })

  describe('loadInitialQweets()', () => {
    test('loads qweets from Firebase', async () => {
      wrapper = mount(PageHome, { localVue })
      await wrapper.vm.$nextTick()

      expect(mockCollection).toHaveBeenCalledWith('qweets')
      expect(mockOrderBy).toHaveBeenCalledWith('date', 'desc')
      expect(mockGet).toHaveBeenCalled()
    })

    test('populates qweets array with valid data', async () => {
      mockGet.mockResolvedValue({
        empty: false,
        docs: [
          {
            id: 'qweet1',
            data: () => ({ content: 'Test 1', date: Date.now(), liked: false })
          },
          {
            id: 'qweet2',
            data: () => ({ content: 'Test 2', date: Date.now() - 1000, liked: true })
          }
        ]
      })

      wrapper = mount(PageHome, { localVue })
      await wrapper.vm.$nextTick()

      expect(wrapper.vm.qweets.length).toBe(2)
      expect(wrapper.vm.qweets[0].id).toBe('qweet1')
      expect(wrapper.vm.qweets[1].id).toBe('qweet2')
    })

    test('filters out invalid qweet data', async () => {
      mockGet.mockResolvedValue({
        empty: false,
        docs: [
          {
            id: 'qweet1',
            data: () => ({ content: 'Valid', date: Date.now(), liked: false })
          },
          {
            id: 'qweet2',
            data: () => ({ content: null, date: Date.now() }) // Invalid: no content
          },
          {
            id: 'qweet3',
            data: () => ({ content: 'Valid but no date' }) // Invalid: no date
          }
        ]
      })

      wrapper = mount(PageHome, { localVue })
      await wrapper.vm.$nextTick()

      // Should only have the valid qweet
      expect(wrapper.vm.qweets.length).toBe(1)
      expect(wrapper.vm.qweets[0].content).toBe('Valid')
    })

    test('handles empty result set', async () => {
      mockGet.mockResolvedValue({
        empty: true,
        docs: []
      })

      wrapper = mount(PageHome, { localVue })
      await wrapper.vm.$nextTick()

      expect(wrapper.vm.qweets.length).toBe(0)
      expect(wrapper.vm.hasMoreQweets).toBe(false)
    })

    test('handles Firebase error gracefully', async () => {
      mockGet.mockRejectedValue(new Error('Firebase error'))

      wrapper = mount(PageHome, { localVue })
      await wrapper.vm.$nextTick()

      // Should not crash
      expect(wrapper.vm.qweets.length).toBe(0)
    })

    test('sets up snapshot listener after loading', async () => {
      wrapper = mount(PageHome, { localVue })
      await wrapper.vm.$nextTick()

      expect(mockOnSnapshot).toHaveBeenCalled()
    })
  })

  describe('loadMoreQweets()', () => {
    beforeEach(() => {
      wrapper = mount(PageHome, { localVue })
      wrapper.vm.qweets = [
        { id: 'qweet1', content: 'Test 1', date: Date.now(), liked: false }
      ]
      wrapper.vm.lastVisibleQweet = { id: 'qweet1' }
      wrapper.vm.hasMoreQweets = true
    })

    test('does not load if hasMoreQweets is false', async () => {
      wrapper.vm.hasMoreQweets = false
      const done = jest.fn()

      await wrapper.vm.loadMoreQweets(0, done)

      expect(mockGet).not.toHaveBeenCalled()
      expect(done).toHaveBeenCalled()
    })

    test('does not load if lastVisibleQweet is null', async () => {
      wrapper.vm.lastVisibleQweet = null
      const done = jest.fn()

      await wrapper.vm.loadMoreQweets(0, done)

      expect(mockGet).not.toHaveBeenCalled()
      expect(done).toHaveBeenCalled()
    })

    test('loads next page of qweets', async () => {
      const done = jest.fn()
      mockGet.mockResolvedValue({
        empty: false,
        docs: [
          {
            id: 'qweet2',
            data: () => ({ content: 'Test 2', date: Date.now() - 1000, liked: false })
          }
        ]
      })

      await wrapper.vm.loadMoreQweets(0, done)
      await wrapper.vm.$nextTick()

      expect(mockStartAfter).toHaveBeenCalled()
      expect(done).toHaveBeenCalled()
    })

    test('avoids duplicate qweets', async () => {
      const done = jest.fn()
      mockGet.mockResolvedValue({
        empty: false,
        docs: [
          {
            id: 'qweet1', // Duplicate
            data: () => ({ content: 'Test 1', date: Date.now(), liked: false })
          }
        ]
      })

      const initialLength = wrapper.vm.qweets.length
      await wrapper.vm.loadMoreQweets(0, done)
      await wrapper.vm.$nextTick()

      // Should not add duplicate
      expect(wrapper.vm.qweets.length).toBe(initialLength)
    })

    test('handles empty result set', async () => {
      const done = jest.fn()
      mockGet.mockResolvedValue({
        empty: true,
        docs: []
      })

      await wrapper.vm.loadMoreQweets(0, done)

      expect(wrapper.vm.hasMoreQweets).toBe(false)
      expect(done).toHaveBeenCalled()
    })

    test('handles Firebase error gracefully', async () => {
      const done = jest.fn()
      mockGet.mockRejectedValue(new Error('Firebase error'))

      await wrapper.vm.loadMoreQweets(0, done)
      await wrapper.vm.$nextTick()

      expect(done).toHaveBeenCalled()
    })
  })

  describe('setupNewQweetsListener()', () => {
    beforeEach(() => {
      wrapper = mount(PageHome, { localVue })
    })

    test('sets up snapshot listener with correct query', () => {
      wrapper.vm.qweets = [
        { id: 'qweet1', content: 'Test', date: 1000, liked: false }
      ]

      wrapper.vm.setupNewQweetsListener()

      expect(mockWhere).toHaveBeenCalledWith('date', '>', 1000)
      expect(mockOnSnapshot).toHaveBeenCalled()
    })

    test('uses current time if no qweets exist', () => {
      wrapper.vm.qweets = []
      const now = Date.now()

      wrapper.vm.setupNewQweetsListener()

      expect(mockWhere).toHaveBeenCalledWith('date', '>', expect.any(Number))
    })

    test('handles listener errors gracefully', () => {
      mockOnSnapshot.mockImplementation((successCallback, errorCallback) => {
        errorCallback(new Error('Listener error'))
        return jest.fn()
      })

      // Should not crash
      expect(() => wrapper.vm.setupNewQweetsListener()).not.toThrow()
    })
  })

  describe('Component Cleanup', () => {
    test('unsubscribes from snapshot listener on destroy', () => {
      const unsubscribe = jest.fn()
      mockOnSnapshot.mockReturnValue(unsubscribe)

      wrapper = mount(PageHome, { localVue })
      wrapper.vm.unsubscribeSnapshot = unsubscribe

      wrapper.destroy()

      expect(unsubscribe).toHaveBeenCalled()
    })

    test('handles missing unsubscribe function gracefully', () => {
      wrapper = mount(PageHome, { localVue })
      wrapper.vm.unsubscribeSnapshot = null

      // Should not crash
      expect(() => wrapper.destroy()).not.toThrow()
    })
  })

  describe('Edge Cases', () => {
    test('handles rapid successive addNewQweet calls', async () => {
      wrapper = mount(PageHome, { localVue })
      
      wrapper.vm.newQweetContent = 'First qweet'
      const promise1 = wrapper.vm.addNewQweet()
      
      wrapper.vm.newQweetContent = 'Second qweet'
      const promise2 = wrapper.vm.addNewQweet()

      await Promise.all([promise1, promise2])

      expect(mockAdd).toHaveBeenCalledTimes(2)
    })

    test('handles qweet with special characters', async () => {
      wrapper = mount(PageHome, { localVue })
      
      wrapper.vm.newQweetContent = 'Test with émojis 🎉 and symbols @#$%'
      await wrapper.vm.addNewQweet()

      expect(mockAdd).toHaveBeenCalledWith(
        expect.objectContaining({
          content: 'Test with émojis 🎉 and symbols @#$%'
        })
      )
    })

    test('handles qweet at exactly 280 characters', async () => {
      wrapper = mount(PageHome, { localVue })
      
      wrapper.vm.newQweetContent = 'a'.repeat(280)
      await wrapper.vm.addNewQweet()

      expect(mockAdd).toHaveBeenCalled()
    })

    test('handles malformed Firebase response', async () => {
      mockGet.mockResolvedValue({
        empty: false,
        docs: [
          {
            id: 'qweet1',
            data: () => null // Malformed
          }
        ]
      })

      wrapper = mount(PageHome, { localVue })
      await wrapper.vm.$nextTick()

      // Should handle gracefully
      expect(wrapper.vm.qweets.length).toBe(0)
    })
  })
})
