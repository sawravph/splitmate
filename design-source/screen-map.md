# Where each design lives

125 designs, 55 app screens. Addresses show the sample data (Flat 4B, Goa trip, Movie nights). The same screen serves every other group and friend.

| Design | Name | Address in the app | Screen | Code |
|---|---|---|---|---|
| 1 | Welcome | `/` | Welcome | [start.tsx](../src/screens/start.tsx) |
| 2 | Welcome reduced motion | `/` | Welcome | [start.tsx](../src/screens/start.tsx) |
| 3 | How it works | `/how` | How | [start.tsx](../src/screens/start.tsx) |
| 4 | Sign up | `/signup` | SignUp | [start.tsx](../src/screens/start.tsx) |
| 5 | Phone number | `/phone` | Phone | [start.tsx](../src/screens/start.tsx) |
| 6 | Enter the code | `/code` | Code | [start.tsx](../src/screens/start.tsx) |
| 7 | Enter the code wrong code | `/code` | Code | [start.tsx](../src/screens/start.tsx) |
| 8 | Log in | `/login` | LogIn | [start.tsx](../src/screens/start.tsx) |
| 9 | Log in wrong password | `/login` | LogIn | [start.tsx](../src/screens/start.tsx) |
| 10 | Reset password | `/reset` | Reset | [start.tsx](../src/screens/start.tsx) |
| 11 | Reset link sent | `/reset/sent` | ResetSent | [start.tsx](../src/screens/start.tsx) |
| 12 | Choose a new password | `/reset/new` | NewPassword | [start.tsx](../src/screens/start.tsx) |
| 13 | Set up your profile | `/profile-setup` | ProfileSetup | [start.tsx](../src/screens/start.tsx) |
| 14 | Pick your character | `/character` | Character | [start.tsx](../src/screens/start.tsx) |
| 15 | Create or join a group | `/start` | Start | [start.tsx](../src/screens/start.tsx) |
| 16 | Create a group | `/groups/new` | CreateGroup | [groups.tsx](../src/screens/groups.tsx) |
| 17 | Invite friends | `/g/flat/invite` | Invite | [groups.tsx](../src/screens/groups.tsx) |
| 18 | Invite friends link copied | `/g/flat/invite` | Invite | [groups.tsx](../src/screens/groups.tsx) |
| 19 | Invite friends share | `/g/flat/invite` | Invite | [groups.tsx](../src/screens/groups.tsx) |
| 20 | Invite friends everyone joined | `/g/flat/invite` | Invite | [groups.tsx](../src/screens/groups.tsx) |
| 21 | Join a group | `/join` | Join | [groups.tsx](../src/screens/groups.tsx) |
| 22 | Invite expired | `/join` | Join | [groups.tsx](../src/screens/groups.tsx) |
| 23 | Invite already used | `/join` | Join | [groups.tsx](../src/screens/groups.tsx) |
| 24 | My groups no groups yet | `/groups` | MyGroups | [groups.tsx](../src/screens/groups.tsx) |
| 25 | My groups | `/groups` | MyGroups | [groups.tsx](../src/screens/groups.tsx) |
| 26 | Group no expenses yet | `/g/flat` | GroupHome | [group.tsx](../src/screens/group.tsx) |
| 27 | Flat 4b group details | `/g/flat` | GroupHome | [group.tsx](../src/screens/group.tsx) |
| 28 | Flat 4b activity | `/g/flat/activity` | GroupActivity | [group.tsx](../src/screens/group.tsx) |
| 29 | Goa trip you owe | `/g/goa` | GroupHome | [group.tsx](../src/screens/group.tsx) |
| 30 | Goa trip balances | `/g/goa/balances` | Balances | [group.tsx](../src/screens/group.tsx) |
| 31 | Goa trip activity | `/g/goa/activity` | GroupActivity | [group.tsx](../src/screens/group.tsx) |
| 32 | Movie nights everyone settled | `/g/movie` | GroupHome | [group.tsx](../src/screens/group.tsx) |
| 33 | Movie nights balances | `/g/movie/balances` | Balances | [group.tsx](../src/screens/group.tsx) |
| 34 | Movie nights activity | `/g/movie/activity` | GroupActivity | [group.tsx](../src/screens/group.tsx) |
| 35 | Members and settings | `/g/flat/members` | Members | [group.tsx](../src/screens/group.tsx) |
| 36 | Options for a member | `/g/flat/members` | Members | [group.tsx](../src/screens/group.tsx) |
| 37 | Remove a member check | `/g/flat/members` | Members | [group.tsx](../src/screens/group.tsx) |
| 38 | Member removed | `/g/flat/members` | Members | [group.tsx](../src/screens/group.tsx) |
| 39 | Edit group | `/g/flat/edit` | EditGroup | [groups.tsx](../src/screens/groups.tsx) |
| 40 | Leave flat 4b choose an owner | `/g/flat/members` | Members | [group.tsx](../src/screens/group.tsx) |
| 41 | Left flat 4b | `/left` | Left | [group.tsx](../src/screens/group.tsx) |
| 42 | Members of goa trip | `/g/goa/members` | Members | [group.tsx](../src/screens/group.tsx) |
| 43 | No permission | `/g/goa/members` | Members | [group.tsx](../src/screens/group.tsx) |
| 44 | Chat with isha | `/chat/isha` | Chat | [home.tsx](../src/screens/home.tsx) |
| 45 | Leave a group with an open balance | `/g/goa/members` | Members | [group.tsx](../src/screens/group.tsx) |
| 46 | Pay and leave check | `/g/goa/members` | Members | [group.tsx](../src/screens/group.tsx) |
| 47 | Left goa trip paid | `/left` | Left | [group.tsx](../src/screens/group.tsx) |
| 48 | Leave with 650 open check | `/g/goa/members` | Members | [group.tsx](../src/screens/group.tsx) |
| 49 | Left goa trip 650 open | `/left` | Left | [group.tsx](../src/screens/group.tsx) |
| 50 | Members of movie nights | `/g/movie/members` | Members | [group.tsx](../src/screens/group.tsx) |
| 51 | Leave movie nights check | `/g/movie/members` | Members | [group.tsx](../src/screens/group.tsx) |
| 52 | Left movie nights | `/left` | Left | [group.tsx](../src/screens/group.tsx) |
| 53 | Dashboard no groups yet | `/home` | Dashboard | [home.tsx](../src/screens/home.tsx) |
| 54 | Messages no chats yet | `/messages` | Messages | [home.tsx](../src/screens/home.tsx) |
| 55 | Notifications nothing yet | `/notifications` | Notifications | [home.tsx](../src/screens/home.tsx) |
| 56 | Dashboard loading | `/home` | Dashboard | [home.tsx](../src/screens/home.tsx) |
| 57 | Dashboard | `/home` | Dashboard | [home.tsx](../src/screens/home.tsx) |
| 58 | All expenses | `/expenses` | AllExpenses | [home.tsx](../src/screens/home.tsx) |
| 59 | Expenses search | `/expenses` | AllExpenses | [home.tsx](../src/screens/home.tsx) |
| 60 | Expenses nothing found | `/expenses` | AllExpenses | [home.tsx](../src/screens/home.tsx) |
| 61 | Notifications | `/notifications` | Notifications | [home.tsx](../src/screens/home.tsx) |
| 62 | Messages | `/messages` | Messages | [home.tsx](../src/screens/home.tsx) |
| 63 | Chat with farhan | `/chat/farhan` | Chat | [home.tsx](../src/screens/home.tsx) |
| 64 | Chat with nikhil | `/chat/nikhil` | Chat | [home.tsx](../src/screens/home.tsx) |
| 65 | Chat with meera | `/chat/meera` | Chat | [home.tsx](../src/screens/home.tsx) |
| 66 | Chat with kabir | `/chat/kabir` | Chat | [home.tsx](../src/screens/home.tsx) |
| 67 | Add expense | `/add` | AddExpense | [add.tsx](../src/screens/add.tsx) |
| 68 | Add expense pick a date | `/add` | AddExpense | [add.tsx](../src/screens/add.tsx) |
| 69 | Add expense your own category | `/add` | AddExpense | [add.tsx](../src/screens/add.tsx) |
| 70 | Add expense pick any emoji | `/add` | AddExpense | [add.tsx](../src/screens/add.tsx) |
| 71 | Add expense missing details | `/add` | AddExpense | [add.tsx](../src/screens/add.tsx) |
| 72 | Who paid who shares it | `/add/who` | WhoShares | [add.tsx](../src/screens/add.tsx) |
| 73 | Split equally | `/add/split` | Split | [add.tsx](../src/screens/add.tsx) |
| 74 | Split by amounts | `/add/split` | Split | [add.tsx](../src/screens/add.tsx) |
| 75 | Split by percent | `/add/split` | Split | [add.tsx](../src/screens/add.tsx) |
| 76 | Review split | `/add/review` | Review | [add.tsx](../src/screens/add.tsx) |
| 77 | Review split uneven total | `/add/review` | Review | [add.tsx](../src/screens/add.tsx) |
| 78 | Possible repeat expense | `/add/review` | Review | [add.tsx](../src/screens/add.tsx) |
| 79 | Couldn t save | `/add/review` | Review | [add.tsx](../src/screens/add.tsx) |
| 80 | Expense added | `/add/done` | AddDone | [add.tsx](../src/screens/add.tsx) |
| 81 | Expense details | `/expense/groceries` | ExpensePage | [expense.tsx](../src/screens/expense.tsx) |
| 82 | Edit expense | `/expense/groceries/edit` | AddExpense | [add.tsx](../src/screens/add.tsx) |
| 83 | Edit expense change the category | `/expense/groceries/edit` | AddExpense | [add.tsx](../src/screens/add.tsx) |
| 84 | Edit expense who paid | `/expense/groceries/edit` | AddExpense | [add.tsx](../src/screens/add.tsx) |
| 85 | Edit expense meera paid | `/expense/groceries/edit` | AddExpense | [add.tsx](../src/screens/add.tsx) |
| 86 | Delete expense confirm | `/expense/groceries` | ExpensePage | [expense.tsx](../src/screens/expense.tsx) |
| 87 | Electricity expense details | `/expense/electricity` | ExpensePage | [expense.tsx](../src/screens/expense.tsx) |
| 88 | Airport cab expense details | `/expense/cab` | ExpensePage | [expense.tsx](../src/screens/expense.tsx) |
| 89 | Film tickets expense details | `/expense/film` | ExpensePage | [expense.tsx](../src/screens/expense.tsx) |
| 90 | Balances who owes whom | `/g/flat/balances` | Balances | [group.tsx](../src/screens/group.tsx) |
| 91 | Settle up | `/settle` | SettleUp | [settle.tsx](../src/screens/settle.tsx) |
| 92 | Record a payment | `/settle/record` | Record | [settle.tsx](../src/screens/settle.tsx) |
| 93 | Confirm payment | `/settle/confirm` | SettleUp | [settle.tsx](../src/screens/settle.tsx) |
| 94 | Payment recorded part paid | `/settle/done` | Recorded | [settle.tsx](../src/screens/settle.tsx) |
| 95 | Did it arrive | `/arrived/farhan-400` | DidItArrive | [settle.tsx](../src/screens/settle.tsx) |
| 96 | Farhan s payment arrived | `/arrived/farhan-400/yes` | Answered | [settle.tsx](../src/screens/settle.tsx) |
| 97 | Farhan s payment hasn t arrived | `/arrived/farhan-400/no` | Answered | [settle.tsx](../src/screens/settle.tsx) |
| 98 | Payment history | `/history` | History | [settle.tsx](../src/screens/settle.tsx) |
| 99 | Payment history nudge sent | `/history` | History | [settle.tsx](../src/screens/settle.tsx) |
| 100 | Pay isha | `/pay/isha` | Pay | [settle.tsx](../src/screens/settle.tsx) |
| 101 | Choose a upi app | `/pay/isha/apps` | Pay | [settle.tsx](../src/screens/settle.tsx) |
| 102 | Isha s qr code | `/pay/isha/qr` | PayQr | [settle.tsx](../src/screens/settle.tsx) |
| 103 | Did you pay | `/pay/isha/did` | Pay | [settle.tsx](../src/screens/settle.tsx) |
| 104 | Payment saved waiting for isha | `/pay/isha/saved` | Saved | [settle.tsx](../src/screens/settle.tsx) |
| 105 | Goa trip waiting for isha | `/g/goa` | GroupHome | [group.tsx](../src/screens/group.tsx) |
| 106 | Goa trip balances waiting for isha | `/g/goa/balances` | Balances | [group.tsx](../src/screens/group.tsx) |
| 107 | Goa trip activity waiting for isha | `/g/goa/activity` | GroupActivity | [group.tsx](../src/screens/group.tsx) |
| 108 | Record a payment you made | `/pay/isha/record` | RecordMine | [settle.tsx](../src/screens/settle.tsx) |
| 109 | Not paid yet | `/pay/isha/not-yet` | NotYet | [settle.tsx](../src/screens/settle.tsx) |
| 110 | No upi id yet | `/pay/isha` | Pay | [settle.tsx](../src/screens/settle.tsx) |
| 111 | No upi id asked isha | `/pay/isha` | Pay | [settle.tsx](../src/screens/settle.tsx) |
| 112 | Activity nothing yet | `/activity` | Activity | [home.tsx](../src/screens/home.tsx) |
| 113 | Activity history | `/activity` | Activity | [home.tsx](../src/screens/home.tsx) |
| 114 | Profile | `/profile` | Profile | [profile.tsx](../src/screens/profile.tsx) |
| 115 | Edit profile | `/profile/edit` | EditProfile | [profile.tsx](../src/screens/profile.tsx) |
| 116 | Change your character | `/profile/character` | ChangeCharacter | [profile.tsx](../src/screens/profile.tsx) |
| 117 | Change password | `/profile/password` | ChangePassword | [profile.tsx](../src/screens/profile.tsx) |
| 118 | Your upi id | `/profile/upi` | UpiId | [profile.tsx](../src/screens/profile.tsx) |
| 119 | Your upi id removed with undo | `/profile/upi` | UpiId | [profile.tsx](../src/screens/profile.tsx) |
| 120 | Notification settings | `/profile/notifications` | NotificationSettings | [profile.tsx](../src/screens/profile.tsx) |
| 121 | How splitting works | `/profile/how` | HowSplitting | [profile.tsx](../src/screens/profile.tsx) |
| 122 | Help and feedback | `/profile/help` | Help | [profile.tsx](../src/screens/profile.tsx) |
| 123 | Delete account | `/profile/delete` | DeleteAccount | [profile.tsx](../src/screens/profile.tsx) |
| 124 | Delete account check | `/profile/delete` | DeleteAccount | [profile.tsx](../src/screens/profile.tsx) |
| 125 | Account deleted | `/deleted` | Deleted | [profile.tsx](../src/screens/profile.tsx) |
