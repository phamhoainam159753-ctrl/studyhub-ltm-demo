/**
 * data.js - Dữ liệu mẫu ban đầu (Seed Data) cho hệ thống StudyHub
 * Bao gồm: Tài khoản (3 vai trò), Bài thảo luận, Tài liệu môn Lập trình mạng, Báo cáo, Nhật ký kiểm duyệt.
 */

const INITIAL_DATA = {
  users: [
    {
      id: "u1",
      username: "minhanh",
      password: "123456",
      fullName: "Nguyễn Minh Anh",
      email: "minhanh@student.edu.vn",
      major: "Công nghệ thông tin",
      bio: "Sinh viên năm 3 thích Web Frontend, Flexbox và JavaScript thuần.",
      role: "user", // user | moderator
      friends: ["u2"],
      friendRequestsSent: [],
      friendRequestsReceived: ["u3"],
      savedResources: ["r1", "r3"],
      savedPosts: ["p1"],
      sharedNotifications: []
    },
    {
      id: "u2",
      username: "hoangnam",
      password: "123456",
      fullName: "Phạm Hoàng Nam",
      email: "hoangnam@student.edu.vn",
      major: "Kỹ thuật phần mềm",
      bio: "Đang ôn tập DOM Event và LocalStorage cho đồ án cuối kỳ Lập trình mạng.",
      role: "user",
      friends: ["u1"],
      friendRequestsSent: [],
      friendRequestsReceived: [],
      savedResources: ["r2"],
      savedPosts: [],
      sharedNotifications: [
        {
          id: "sn1",
          fromUserId: "u1",
          resourceId: "r1",
          note: "Nam xem slide CSS Flexbox này nhé, dễ hiểu lắm!",
          createdAt: "2026-12-08T10:00:00"
        }
      ]
    },
    {
      id: "u3",
      username: "thuha",
      password: "123456",
      fullName: "Lê Thu Hà",
      email: "thuha@student.edu.vn",
      major: "Hệ thống thông tin",
      bio: "Tìm bạn cùng nhóm trao đổi tài liệu HTML5 & Form.",
      role: "user",
      friends: [],
      friendRequestsSent: ["u1"],
      friendRequestsReceived: [],
      savedResources: [],
      savedPosts: [],
      sharedNotifications: []
    },
    {
      id: "u4",
      username: "mod_thayhung",
      password: "123456",
      fullName: "TS. Lê Quang Hùng",
      email: "hunglq@university.edu.vn",
      major: "Giảng viên / Kiểm duyệt viên",
      bio: "Phụ trách kiểm duyệt nội dung học thuật và hỗ trợ sinh viên môn Lập trình mạng.",
      role: "moderator",
      friends: ["u1", "u2"],
      friendRequestsSent: [],
      friendRequestsReceived: [],
      savedResources: ["r1"],
      savedPosts: [],
      sharedNotifications: []
    }
  ],

  posts: [
    {
      id: "p1",
      authorId: "u1",
      title: "Tổng hợp kinh nghiệm chia bố cục Responsive bằng CSS Flexbox & Grid",
      topic: "CSS & Responsive",
      content:
        "Chào mọi người, khi làm đồ án cuối kỳ môn Lập trình mạng, mình thấy kết hợp CSS Grid cho khung tổng thể (3 cột trên Desktop) và Flexbox cho thanh điều hướng + các thẻ bài viết rất gọn.\n\nLưu ý đặt @media (max-width: 768px) để chuyển sang 1 cột trên điện thoại cho khỏi bị tràn ngang nhé!",
      scope: "public", // public | friends | only_me
      status: "approved", // pending | approved | needs_edit
      modNote: "",
      mediaType: "image",
      mediaUrl: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=900&q=70",
      likes: ["u2", "u3", "u4"],
      dislikes: [],
      createdAt: "2026-12-09T09:15:00",
      comments: [
        {
          id: "c1",
          authorId: "u2",
          content: "Chuẩn luôn! Mình áp dụng theo file Tuần 4 - Display, Position Flexbox.pdf thấy rất mượt.",
          mediaType: "none",
          mediaUrl: "",
          createdAt: "2026-12-09T09:30:00",
          replies: [
            {
              id: "rep1",
              authorId: "u1",
              content: "Đúng rồi Nam, nhớ thêm box-sizing: border-box nữa nha!",
              createdAt: "2026-12-09T09:45:00"
            }
          ]
        }
      ]
    },
    {
      id: "p2",
      authorId: "u2",
      title: "Cách lưu danh sách bài viết và tài khoản bằng LocalStorage không bị mất khi F5",
      topic: "LocalStorage & API",
      content:
        "Mọi người nhớ dùng JSON.stringify(data) trước khi gọi localStorage.setItem(), và dùng JSON.parse() khi lấy ra nhé. Nếu dữ liệu chưa có trong localStorage thì nạp dữ liệu mẫu ban đầu.",
      scope: "public",
      status: "approved",
      modNote: "",
      mediaType: "video",
      mediaUrl: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
      likes: ["u1", "u4"],
      dislikes: [],
      createdAt: "2026-12-09T14:20:00",
      comments: []
    },
    {
      id: "p3",
      authorId: "u1",
      title: "[Nhóm bạn thân] Lịch ôn tập vấn đáp HTML, CSS, JS thuần tuần này",
      topic: "Hỏi đáp Đồ án",
      content:
        "Bài này mình để chế độ Friends để chỉ bạn bè trong danh sách mới nhìn thấy. Tối thứ 5 lúc 20h mình và Nam cùng rà soát lại phần DOM Event và Form validation nhé!",
      scope: "friends",
      status: "approved",
      modNote: "",
      mediaType: "none",
      mediaUrl: "",
      likes: ["u2"],
      dislikes: [],
      createdAt: "2026-12-09T19:00:00",
      comments: []
    },
    {
      id: "p4",
      authorId: "u3",
      title: "Hỏi về sự khác nhau giữa event.target và event.currentTarget trong DOM Event",
      topic: "JavaScript & DOM",
      content:
        "Khi mình gắn sự kiện click lên thẻ cha <ul> bằng Event Delegation thì lấy nút <li> vừa bấm bằng event.target hay event.currentTarget vậy mọi người?",
      scope: "public",
      status: "pending", // Đang chờ kiểm duyệt để Moderator demo chức năng duyệt bài
      modNote: "",
      mediaType: "none",
      mediaUrl: "",
      likes: [],
      dislikes: [],
      createdAt: "2026-12-10T08:10:00",
      comments: []
    }
  ],

  resources: [
    {
      id: "r1",
      authorId: "u1",
      title: "Tuần 4 - Display, Position & Flexbox.pdf",
      topic: "CSS & Responsive",
      type: "PDF",
      scope: "public",
      status: "approved",
      modNote: "",
      url: "https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_flexible_box_layout",
      localPath: "D:\\Study\\Lập trình mạng\\Tuần 4 - Display, Position  Flexbox.pdf",
      description: "Tài liệu chính thức môn Lập trình mạng hướng dẫn Display, Position và Flexbox chia layout hiện đại.",
      helpfulCount: 18,
      helpfulBy: ["u2", "u4"],
      savedCount: 12,
      createdAt: "2026-12-05T08:00:00"
    },
    {
      id: "r2",
      authorId: "u2",
      title: "Xử lý Form JS và LocalStorage (DOM_Event.pdf)",
      topic: "LocalStorage & API",
      type: "PDF",
      scope: "public",
      status: "approved",
      modNote: "",
      url: "https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage",
      localPath: "D:\\Study\\Lập trình mạng\\Xử lý form js và local.pdf",
      description: "Tổng hợp cách lấy dữ liệu Form HTML bằng JavaScript, kiểm tra hợp lệ và lưu trữ xuống LocalStorage.",
      helpfulCount: 24,
      helpfulBy: ["u1", "u3", "u4"],
      savedCount: 19,
      createdAt: "2026-12-06T11:30:00"
    },
    {
      id: "r3",
      authorId: "u4",
      title: "Slide 03 CSS & 04 JS Update - Tài liệu ôn tập trọng tâm",
      topic: "JavaScript & DOM",
      type: "Slide",
      scope: "public",
      status: "approved",
      modNote: "",
      url: "https://developer.mozilla.org/en-US/docs/Web/API/Document_Object_Model",
      localPath: "D:\\Study\\Lập trình mạng\\04 JS (update).pdf",
      description: "Slide bài giảng cập nhật về Hàm, Mảng, Vòng lặp, Đối tượng và thao tác DOM cơ bản đến nâng cao.",
      helpfulCount: 31,
      helpfulBy: ["u1", "u2"],
      savedCount: 25,
      createdAt: "2026-12-07T15:00:00"
    },
    {
      id: "r4",
      authorId: "u1",
      title: "Bộ đề ôn tập HTML & Form (index.html + app.js)",
      topic: "HTML & Form",
      type: "Code",
      scope: "friends",
      status: "approved",
      modNote: "",
      url: "https://developer.mozilla.org/en-US/docs/Learn/Forms",
      localPath: "D:\\Study\\Lập trình mạng\\ôn tập\\app.js",
      description: "Mã nguồn ôn tập chia sẻ riêng cho bạn bè tham khảo trước buổi vấn đáp.",
      helpfulCount: 9,
      helpfulBy: ["u2"],
      savedCount: 5,
      createdAt: "2026-12-09T20:15:00"
    }
  ],

  reports: [
    {
      id: "rep_01",
      targetType: "post", // post | resource
      targetId: "p2",
      reporterId: "u3",
      reason: "Thông tin sai lệch kiến thức",
      note: "Cần bổ sung lưu ý về giới hạn dung lượng 5MB của LocalStorage.",
      priority: "medium", // high | medium | low
      status: "pending", // pending | resolved | dismissed
      resolutionNote: "",
      createdAt: "2026-12-09T18:00:00"
    }
  ],

  messages: [
    {
      id: "m1",
      fromId: "u2",
      toId: "u1",
      text: "Minh Anh ơi, phần kiểm duyệt bài viết mình test bằng tài khoản mod_thayhung nhé!",
      createdAt: "2026-12-09T21:00:00"
    },
    {
      id: "m2",
      fromId: "u1",
      toId: "u2",
      text: "Ok Nam, mình đã tạo sẵn bài pending của Thu Hà để thầy/mod bấm duyệt thử luôn rồi.",
      createdAt: "2026-12-09T21:05:00"
    }
  ],

  modLogs: [
    {
      id: "log1",
      modId: "u4",
      action: "Duyệt tài liệu",
      targetTitle: "Slide 03 CSS & 04 JS Update",
      createdAt: "2026-12-07T15:05:00"
    }
  ]
};
