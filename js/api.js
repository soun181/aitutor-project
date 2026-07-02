/* ============================================================
   AITUTOR — API LAYER
   ორი ნაწილი:
   1) FakeAPI — გვიმეორებს რეალურ backend-ს Promise + setTimeout-ით
      (რეგისტრაცია/ავტორიზაცია — მონაცემი inLocalStorage-შია,
      მაგრამ ინტერფეისი ისეა აწყობილი, თითქოს ქსელური მოთხოვნაა).
   2) LiveAPI — რეალური fetch() საჯარო API-ebისკენ (async/await).
   ============================================================ */

const NETWORK_DELAY = () => 500 + Math.random() * 500;

const FakeAPI = {
  _users() { return Store.get('users', []); },
  _saveUsers(list) { Store.set('users', list); },

  register({ firstName, lastName, email, password }) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const users = this._users();
        if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
          reject({ status: 409, message: 'ამ მეილით მომხმარებელი უკვე რეგისტრირებულია' });
          return;
        }
        const user = {
          id: 'u_' + Date.now(),
          firstName, lastName, email,
          password, // დემო-პროექტია — რეალურ სისტემაში ეს არასდროს ინახება plaintext-ად
          role: email.toLowerCase() === 'sounarbalet@gmail.com' ? 'lecturer' : 'student',
          createdAt: Date.now(),
          progress: {},
          quizHistory: []
        };
        users.push(user);
        this._saveUsers(users);
        resolve({ status: 201, user });
      }, NETWORK_DELAY());
    });
  },

  login({ email, password }) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const users = this._users();
        const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
        if (!user || user.password !== password) {
          reject({ status: 401, message: 'მეილი ან პაროლი არასწორია' });
          return;
        }
        resolve({ status: 200, user });
      }, NETWORK_DELAY());
    });
  },

  updateUser(updated) {
    return new Promise((resolve) => {
      setTimeout(() => {
        const users = this._users().map(u => u.id === updated.id ? updated : u);
        this._saveUsers(users);
        resolve({ status: 200, user: updated });
      }, 250);
    });
  }
};
window.FakeAPI = FakeAPI;

/* ---------------- LiveAPI — real network calls ---------------- */
const LiveAPI = {
  /** ლიდერბორდისთვის რეალური ავატარები randomuser.me-დან */
  async fetchAvatars(count = 6) {
    try {
      const res = await fetch(`https://randomuser.me/api/?results=${count}&inc=name,picture,nat&noinfo`);
      if (!res.ok) throw new Error('network error');
      const data = await res.json();
      return data.results;
    } catch (err) {
      console.warn('LiveAPI.fetchAvatars failed, using fallback', err);
      return [];
    }
  },

  /** "საზოგადოების განხილვები" სექციისთვის — რეალური GET jsonplaceholder-იდან */
  async fetchDiscussions(count = 4) {
    try {
      const res = await fetch(`https://jsonplaceholder.typicode.com/posts?_limit=${count}`);
      if (!res.ok) throw new Error('network error');
      return await res.json();
    } catch (err) {
      console.warn('LiveAPI.fetchDiscussions failed', err);
      return [];
    }
  }
};
window.LiveAPI = LiveAPI;
