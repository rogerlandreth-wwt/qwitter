// Mock Firebase
const mockCollection = jest.fn()
const mockDoc = jest.fn()
const mockAdd = jest.fn()
const mockUpdate = jest.fn()
const mockDelete = jest.fn()
const mockGet = jest.fn()
const mockOrderBy = jest.fn()
const mockLimit = jest.fn()
const mockStartAfter = jest.fn()
const mockWhere = jest.fn()
const mockOnSnapshot = jest.fn()

const db = {
  collection: mockCollection
}

mockCollection.mockReturnValue({
  add: mockAdd,
  doc: mockDoc,
  orderBy: mockOrderBy,
  where: mockWhere,
  get: mockGet,
  onSnapshot: mockOnSnapshot
})

mockDoc.mockReturnValue({
  update: mockUpdate,
  delete: mockDelete
})

mockOrderBy.mockReturnValue({
  limit: mockLimit,
  get: mockGet
})

mockLimit.mockReturnValue({
  get: mockGet,
  startAfter: mockStartAfter
})

mockStartAfter.mockReturnValue({
  limit: mockLimit,
  get: mockGet
})

mockWhere.mockReturnValue({
  onSnapshot: mockOnSnapshot
})

export default db

export {
  mockCollection,
  mockDoc,
  mockAdd,
  mockUpdate,
  mockDelete,
  mockGet,
  mockOrderBy,
  mockLimit,
  mockStartAfter,
  mockWhere,
  mockOnSnapshot
}
