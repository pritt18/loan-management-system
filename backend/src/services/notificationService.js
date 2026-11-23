import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';

export const sendNotification = async ({
  recipientId,
  applicationId = null,
  type = 'STATUS_CHANGE',
  title,
  message,
  channel = 'EMAIL_SIMULATION',
}) => {
  try {
    const user = await User.findById(recipientId);
    const recipientEmail = user ? user.email : 'unknown@domain.com';
    const recipientName = user ? user.name : 'Applicant';

    const notification = await Notification.create({
      recipient: recipientId,
      applicationId,
      type,
      title,
      message,
      channel,
    });

    // Console simulation of transactional email
    console.log('\n================== [NOTIFICATION SIMULATION] ==================');
    console.log(`Channel  : ${channel}`);
    console.log(`To       : ${recipientName} <${recipientEmail}>`);
    console.log(`Subject  : [LMS] ${title}`);
    console.log(`Timestamp: ${new Date().toISOString()}`);
    console.log('----------------------------------------------------------------');
    console.log(`Body     : ${message}`);
    console.log('================================================================\n');

    return notification;
  } catch (error) {
    console.error('Failed to create or simulate notification:', error.message);
  }
};
