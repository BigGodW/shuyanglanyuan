Component({
  data: {
    visible: false,
    phone: '',
    label: '联系客服'
  },

  lifetimes: {
    attached() {
      const apply = (settings) => {
        const contact = (settings && settings.contact) || {}
        const phone = String(contact.phone || '').trim()
        const visible = contact.showPhoneContact !== false
        this.setData({
          visible,
          phone,
          label: phone ? `拨打客服电话 ${phone}` : '联系客服'
        })
      }
      const app = getApp()
      if (app && app.globalData && app.globalData.settings) {
        apply(app.globalData.settings)
      } else if (app && app.getSettings) {
        app.getSettings().then(apply).catch(() => {})
      }
    }
  },

  methods: {
    onTap() {
      const phone = this.data.phone
      if (!phone) {
        wx.switchTab({ url: '/pages/contact/contact' })
        return
      }
      const dial = phone.replace(/[^\d+*#,;]/g, '')
      if (!dial) {
        wx.switchTab({ url: '/pages/contact/contact' })
        return
      }
      wx.makePhoneCall({
        phoneNumber: dial,
        fail() {}
      })
    }
  }
})
