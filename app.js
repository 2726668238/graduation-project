// app.js
App({
  globalData: {
    userInfo: null,
    isLogin: false,
    openid: null,
    role: 'user'
  },

  onLaunch: function () {
    console.log('小程序启动')
    
    // 初始化云开发
    wx.cloud.init({
      env: '你的云环境ID', // 重要：需要替换为你的环境ID
      traceUser: true
    })
    
    // 检查登录状态
    this.checkLoginStatus()
  },

  // 检查登录状态
  checkLoginStatus: function() {
    // 从本地存储获取
    const userInfo = wx.getStorageSync('userInfo')
    const openid = wx.getStorageSync('openid')
    
    if (userInfo && openid) {
      this.globalData.userInfo = userInfo
      this.globalData.isLogin = true
      this.globalData.openid = openid
      this.globalData.role = userInfo.role || 'user'
      console.log('从本地存储恢复登录状态')
      
      // 触发登录成功回调
      if (this.loginSuccessCallback) {
        this.loginSuccessCallback(userInfo)
      }
      
      return true
    }
    
    console.log('本地无登录信息，需要登录')
    return false
  },

  // 一键登录
  login: function() {
    return new Promise((resolve, reject) => {
      // 先获取微信登录code
      wx.login({
        success: (loginRes) => {
          if (loginRes.code) {
            // 获取用户信息
            wx.getUserProfile({
              desc: '用于完善用户资料',
              success: async (profileRes) => {
                try {
                  wx.showLoading({
                    title: '登录中...',
                  })
                  
                  // 调用云函数登录
                  const result = await wx.cloud.callFunction({
                    name: 'login',
                    data: {
                      userInfo: profileRes.userInfo
                    }
                  })
                  
                  wx.hideLoading()
                  
                  if (result.result.code === 200) {
                    const userData = result.result.data
                    
                    // 保存到全局和本地
                    this.globalData.userInfo = userData
                    this.globalData.isLogin = true
                    this.globalData.openid = userData.openid
                    this.globalData.role = userData.role || 'user'
                    
                    wx.setStorageSync('userInfo', userData)
                    wx.setStorageSync('openid', userData.openid)
                    
                    console.log('登录成功:', userData)
                    
                    // 触发登录成功回调
                    if (this.loginSuccessCallback) {
                      this.loginSuccessCallback(userData)
                    }
                    
                    resolve(userData)
                  } else {
                    reject(new Error(result.result.message))
                  }
                } catch (error) {
                  wx.hideLoading()
                  console.error('登录失败:', error)
                  reject(error)
                }
              },
              fail: (err) => {
                console.error('获取用户信息失败:', err)
                reject(err)
              }
            })
          } else {
            reject(new Error('获取code失败'))
          }
        },
        fail: (err) => {
          reject(err)
        }
      })
    })
  },

  // 静默登录（仅获取openid）
  silentLogin: function() {
    return new Promise((resolve, reject) => {
      wx.login({
        success: async (res) => {
          if (res.code) {
            try {
              // 调用云函数登录，不传递用户信息
              const result = await wx.cloud.callFunction({
                name: 'login',
                data: {} // 不传递userInfo，云函数会返回已有用户或创建基础用户
              })
              
              if (result.result.code === 200) {
                const userData = result.result.data
                
                // 保存到全局和本地
                this.globalData.userInfo = userData
                this.globalData.isLogin = true
                this.globalData.openid = userData.openid
                this.globalData.role = userData.role || 'user'
                
                wx.setStorageSync('userInfo', userData)
                wx.setStorageSync('openid', userData.openid)
                
                console.log('静默登录成功:', userData)
                
                // 触发登录成功回调
                if (this.loginSuccessCallback) {
                  this.loginSuccessCallback(userData)
                }
                
                resolve(userData)
              } else {
                reject(new Error(result.result.message))
              }
            } catch (error) {
              console.error('静默登录失败:', error)
              reject(error)
            }
          } else {
            reject(new Error('获取code失败'))
          }
        }
      })
    })
  },

  // 退出登录
  logout: function() {
    // 清除本地存储
    wx.removeStorageSync('userInfo')
    wx.removeStorageSync('openid')
    
    // 清除全局数据
    this.globalData.userInfo = null
    this.globalData.isLogin = false
    this.globalData.openid = null
    this.globalData.role = 'user'
    
    console.log('退出登录成功')
  },

  // 检查是否需要登录
  checkAuth: function() {
    if (!this.globalData.isLogin) {
      // 尝试从本地恢复
      const hasLocalData = this.checkLoginStatus()
      if (!hasLocalData) {
        return false
      }
    }
    return true
  }
})