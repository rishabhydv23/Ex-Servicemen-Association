export type Notification = {
  _id: string
  title: string
  message: string
  date: string
  createdAt: string
}

export type Event = {
  _id: string
  title: string
  description: string
  date: string
  imageUrls: string[]
  tags?: string[]
}

export type Photo = {
  _id: string
  url: string
  title?: string
  tags?: string[]
  eventId?: string
}

export type Member = {
  _id: string
  name: string
  role: string
  bio?: string
  photoUrl?: string
  mobile?: string
  priority?: number
}

export type RegisteredUser = {
  _id: string
  name: string
  email: string
  emailVerified?: boolean
  phone?: string
  address?: string
  membershipStatus: 'pending' | 'active' | 'inactive' | 'rejected'
  memberId?: string
  serviceDetails?: {
    branch?: string
    rank?: string
    serviceNumber?: string
    fromDate?: string
    toDate?: string
  }
  createdAt: string
}


