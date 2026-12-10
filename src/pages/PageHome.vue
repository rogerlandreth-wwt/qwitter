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
      let newQweet = {
        content: this.newQweetContent,
        date: Date.now(),
        liked: false
      }
      db.collection('qweets').add(newQweet).then((docRef) => {
        console.log('Document written with ID: ', docRef.id)
        // Prepend the new qweet to the list immediately
        newQweet.id = docRef.id
        this.qweets.unshift(newQweet)
      }).catch(function(error) {
        console.error('Error adding document: ', error)
      })
      this.newQweetContent = ''
    },
    deleteQweet(qweet) {
      db.collection('qweets').doc(qweet.id).delete().then(() => {
        console.log('Document successfully deleted!')
        // Remove from local array
        let index = this.qweets.findIndex(q => q.id === qweet.id)
        if (index !== -1) {
          this.qweets.splice(index, 1)
        }
      }).catch(function(error) {
        console.error('Error removing document: ', error)
      })
    },
    toggleLiked(qweet) {
      db.collection('qweets').doc(qweet.id).update({
        liked: !qweet.liked
      })
      .then(() => {
        console.log('Document successfully updated!')
        // Update local array
        let index = this.qweets.findIndex(q => q.id === qweet.id)
        if (index !== -1) {
          this.qweets[index].liked = !this.qweets[index].liked
        }
      })
      .catch(function(error) {
        console.error('Error updating document: ', error)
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
            this.qweets.push(qweet)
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
        })
    },
    loadMoreQweets(index, done) {
      if (!this.hasMoreQweets) {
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
            this.qweets.push(qweet)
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
          done()
        })
    },
    setupNewQweetsListener() {
      // Listen only for new qweets added after the initial load
      // This ensures real-time updates for new qweets without reloading everything
      const latestQweetDate = this.qweets.length > 0 ? this.qweets[0].date : Date.now()
      
      this.unsubscribeSnapshot = db.collection('qweets')
        .where('date', '>', latestQweetDate)
        .onSnapshot((snapshot) => {
          snapshot.docChanges().forEach((change) => {
            if (change.type === 'added') {
              let qweet = change.doc.data()
              qweet.id = change.doc.id
              // Only add if not already in the list (avoid duplicates)
              if (!this.qweets.find(q => q.id === qweet.id)) {
                console.log('New qweet: ', qweet)
                this.qweets.unshift(qweet)
              }
            }
          })
        })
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
