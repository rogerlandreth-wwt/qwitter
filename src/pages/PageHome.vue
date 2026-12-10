<template>
  <q-page class="relative-position">
    <q-scroll-area class="absolute full-width full-height">
      <div class="q-py-lg q-px-md row items-end q-col-gutter-md">
        <div class="col">
          <q-input
            v-model="newQweetContent"
            class="new-qweet"
            placeholder="What's happening?"
            maxlength="280"
            bottom-slots
            counter
            autogrow
          >
            <template v-slot:before>
              <q-avatar size="xl">
                <img src="https://s.gravatar.com/avatar/ce7f3697e231df38b3ca6065848520da?s=80">
              </q-avatar>
            </template>
          </q-input>
        </div>
        <div class="col col-shrink">
          <q-btn
            @click="addNewQweet"
            :disable="!newQweetContent"
            class="q-mb-lg"
            color="primary"
            label="Qweet"
            rounded
            unelevated
            no-caps
          />
        </div>
      </div>

      <q-separator
        class="divider"
        color="grey-2"
        size="10px"
      />

      <q-list separator>
        <transition-group
          appear
          enter-active-class="animated fadeIn slow"
          leave-active-class="animated fadeOut slow"
        >
          <q-item
            v-for="qweet in qweets"
            :key="qweet.id"
            class="qweet q-py-md"
          >
            <q-item-section avatar top>
              <q-avatar size="xl">
                <img src="https://s.gravatar.com/avatar/ce7f3697e231df38b3ca6065848520da?s=80">
              </q-avatar>
            </q-item-section>

            <q-item-section>
              <q-item-label class="text-subtitle1">
                <strong>Danny Connell</strong>
                <span class="text-grey-7">
                  @danny__connell 
                  <br class="lt-md">&bull; {{ qweet.date | relativeDate }}
                </span>
              </q-item-label>
              <q-item-label class="qweet-content text-body1">{{ qweet.content }}</q-item-label>
              <div class="qweet-icons row justify-between q-mt-sm">
                <q-btn
                  color="grey"
                  icon="far fa-comment"
                  size="sm"
                  flat
                  round
                />
                <q-btn
                  color="grey"
                  icon="fas fa-retweet"
                  size="sm"
                  flat
                  round
                />
                <q-btn
                  @click="toggleLiked(qweet)"
                  :color="qweet.liked ? 'pink' : 'grey'"
                  :icon="qweet.liked ? 'fas fa-heart' : 'far fa-heart'"
                  size="sm"
                  flat
                  round
                />
                <q-btn
                  @click="deleteQweet(qweet)"
                  color="grey"
                  icon="fas fa-trash"
                  size="sm"
                  flat
                  round
                />
              </div>
            </q-item-section>
          </q-item>
        </transition-group>
      </q-list>

      <q-infinite-scroll @load="loadMoreQweets" :offset="250">
        <template v-slot:loading>
          <div class="row justify-center q-my-md">
            <q-spinner-dots color="primary" size="40px" />
          </div>
        </template>
      </q-infinite-scroll>
    </q-scroll-area>
  </q-page>
</template>

<script>
import db from 'src/boot/firebase'
import { formatDistance } from 'date-fns'

export default {
  name: 'PageHome',
  data() {
    return {
      newQweetContent: '',
      qweets: [],
      pageSize: 10,
      lastVisibleQweet: null,
      hasMoreQweets: true,
      unsubscribeSnapshot: null
    }
  },
  methods: {
    addNewQweet() {
      // Validate content
      if (!this.newQweetContent || !this.newQweetContent.trim()) {
        this.$q.notify({
          type: 'warning',
          message: 'Please enter some content for your Qweet',
          position: 'top'
        })
        return
      }

      const trimmedContent = this.newQweetContent.trim()
      
      // Validate length
      if (trimmedContent.length > 280) {
        this.$q.notify({
          type: 'warning',
          message: 'Qweet must be 280 characters or less',
          position: 'top'
        })
        return
      }

      let newQweet = {
        content: trimmedContent,
        date: Date.now(),
        liked: false
      }
      
      db.collection('qweets').add(newQweet).then((docRef) => {
        console.log('Document written with ID: ', docRef.id)
        // Prepend the new qweet to the list immediately
        newQweet.id = docRef.id
        this.qweets.unshift(newQweet)
        this.$q.notify({
          type: 'positive',
          message: 'Qweet posted successfully!',
          position: 'top',
          timeout: 1500
        })
      }).catch((error) => {
        console.error('Error adding document: ', error)
        this.$q.notify({
          type: 'negative',
          message: 'Failed to post Qweet. Please try again.',
          position: 'top'
        })
      })
      
      this.newQweetContent = ''
    },
    deleteQweet(qweet) {
      // Validate qweet object
      if (!qweet || !qweet.id) {
        console.error('Invalid qweet object for deletion')
        this.$q.notify({
          type: 'negative',
          message: 'Cannot delete: Invalid qweet',
          position: 'top'
        })
        return
      }

      // Show confirmation dialog
      this.$q.dialog({
        title: 'Confirm Delete',
        message: 'Are you sure you want to delete this Qweet?',
        cancel: true,
        persistent: true
      }).onOk(() => {
        db.collection('qweets').doc(qweet.id).delete().then(() => {
          console.log('Document successfully deleted!')
          // Remove from local array
          let index = this.qweets.findIndex(q => q.id === qweet.id)
          if (index !== -1) {
            this.qweets.splice(index, 1)
          }
          this.$q.notify({
            type: 'positive',
            message: 'Qweet deleted successfully',
            position: 'top',
            timeout: 1500
          })
        }).catch((error) => {
          console.error('Error removing document: ', error)
          this.$q.notify({
            type: 'negative',
            message: 'Failed to delete Qweet. Please try again.',
            position: 'top'
          })
        })
      })
    },
    toggleLiked(qweet) {
      // Validate qweet object
      if (!qweet || !qweet.id) {
        console.error('Invalid qweet object for like toggle')
        this.$q.notify({
          type: 'negative',
          message: 'Cannot like: Invalid qweet',
          position: 'top'
        })
        return
      }

      // Optimistically update UI
      let index = this.qweets.findIndex(q => q.id === qweet.id)
      if (index === -1) {
        console.error('Qweet not found in local array')
        return
      }
      
      const previousLikedState = this.qweets[index].liked
      this.qweets[index].liked = !previousLikedState

      db.collection('qweets').doc(qweet.id).update({
        liked: !previousLikedState
      })
      .then(() => {
        console.log('Document successfully updated!')
      })
      .catch((error) => {
        console.error('Error updating document: ', error)
        // Revert optimistic update on error
        this.qweets[index].liked = previousLikedState
        this.$q.notify({
          type: 'negative',
          message: 'Failed to update like status. Please try again.',
          position: 'top'
        })
      })
    },
    loadInitialQweets() {
      // Load the first page of qweets
      db.collection('qweets')
        .orderBy('date', 'desc')
        .limit(this.pageSize)
        .get()
        .then((snapshot) => {
          if (snapshot.empty) {
            this.hasMoreQweets = false
            return
          }
          
          snapshot.forEach((doc) => {
            let qweet = doc.data()
            qweet.id = doc.id
            // Validate qweet data
            if (qweet.content && qweet.date !== undefined) {
              this.qweets.push(qweet)
            } else {
              console.warn('Invalid qweet data:', qweet)
            }
          })
          
          // Store the last visible document for pagination
          this.lastVisibleQweet = snapshot.docs[snapshot.docs.length - 1]
          
          // Check if there are more qweets
          if (snapshot.docs.length < this.pageSize) {
            this.hasMoreQweets = false
          }
          
          // Set up real-time listener for new qweets only
          this.setupNewQweetsListener()
        })
        .catch((error) => {
          console.error('Error loading qweets: ', error)
          this.$q.notify({
            type: 'negative',
            message: 'Failed to load Qweets. Please refresh the page.',
            position: 'top'
          })
        })
    },
    loadMoreQweets(index, done) {
      if (!this.hasMoreQweets) {
        done()
        return
      }

      // Validate pagination state
      if (!this.lastVisibleQweet) {
        console.error('No last visible qweet for pagination')
        done()
        return
      }
      
      // Load the next page of qweets
      db.collection('qweets')
        .orderBy('date', 'desc')
        .startAfter(this.lastVisibleQweet)
        .limit(this.pageSize)
        .get()
        .then((snapshot) => {
          if (snapshot.empty) {
            this.hasMoreQweets = false
            done()
            return
          }
          
          snapshot.forEach((doc) => {
            let qweet = doc.data()
            qweet.id = doc.id
            // Validate qweet data and avoid duplicates
            if (qweet.content && qweet.date !== undefined) {
              if (!this.qweets.find(q => q.id === qweet.id)) {
                this.qweets.push(qweet)
              }
            } else {
              console.warn('Invalid qweet data:', qweet)
            }
          })
          
          // Update the last visible document
          this.lastVisibleQweet = snapshot.docs[snapshot.docs.length - 1]
          
          // Check if there are more qweets
          if (snapshot.docs.length < this.pageSize) {
            this.hasMoreQweets = false
          }
          
          done()
        })
        .catch((error) => {
          console.error('Error loading more qweets: ', error)
          this.$q.notify({
            type: 'negative',
            message: 'Failed to load more Qweets',
            position: 'top',
            timeout: 2000
          })
          done()
        })
    },
    setupNewQweetsListener() {
      // Listen only for new qweets added after the initial load
      // This ensures real-time updates for new qweets without reloading everything
      const latestQweetDate = this.qweets.length > 0 ? this.qweets[0].date : Date.now()
      
      try {
        this.unsubscribeSnapshot = db.collection('qweets')
          .where('date', '>', latestQweetDate)
          .onSnapshot((snapshot) => {
            snapshot.docChanges().forEach((change) => {
              if (change.type === 'added') {
                let qweet = change.doc.data()
                qweet.id = change.doc.id
                // Validate qweet data and avoid duplicates
                if (qweet.content && qweet.date !== undefined) {
                  if (!this.qweets.find(q => q.id === qweet.id)) {
                    console.log('New qweet: ', qweet)
                    this.qweets.unshift(qweet)
                  }
                } else {
                  console.warn('Invalid qweet data from listener:', qweet)
                }
              }
            })
          }, (error) => {
            console.error('Error in snapshot listener: ', error)
            this.$q.notify({
              type: 'warning',
              message: 'Real-time updates temporarily unavailable',
              position: 'top',
              timeout: 3000
            })
          })
      } catch (error) {
        console.error('Error setting up snapshot listener: ', error)
      }
    }
  },
  filters: {
    relativeDate(value) {
      return formatDistance(value, new Date())
    }
  },
  mounted() {
    this.loadInitialQweets()
  },
  beforeDestroy() {
    // Clean up the snapshot listener when component is destroyed
    if (this.unsubscribeSnapshot) {
      this.unsubscribeSnapshot()
    }
  }
}
</script>

<style lang="sass">
.new-qweet
  textarea
    font-size: 19px
    line-height: 1.4 !important
.divider
  border-top: 1px solid
  border-bottom: 1px solid
  border-color: $grey-4
.qweet:not(:first-child)
  border-top: 1px solid rgba(0, 0, 0, 0.12)
.qweet-content
  white-space: pre-line
.qweet-icons
  margin-left: -5px
</style>
