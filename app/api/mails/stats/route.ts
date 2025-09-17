import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { gmailApi } from "@/lib/EmailUtilities/server-api-client";

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }

    const labelsData = await gmailApi.getLabels();
    const profileData = await gmailApi.getProfile();
    const importantLabels = [
      "INBOX",
      "SENT",
      "DRAFT",
      "SPAM",
      "TRASH",
      "STARRED",
      "IMPORTANT",
    ];
    const labelStats: any = {};
    const additionalLabels: any = {};
    const labelMap: any = {};
    labelsData.labels.forEach((label: any) => {
      labelMap[label.id] = label;
    });
    for (const labelId of importantLabels) {
      const label = labelMap[labelId];
      if (label) {
        try {
          let totalMessages = 0;
          let totalThreads = 0;
          if (labelId === "INBOX") {
            totalMessages = profileData.messagesTotal || 0;
            totalThreads = profileData.threadsTotal || 0;
          } else {
            try {
              const messagesData = await gmailApi.getMessagesForLabel(labelId);
              totalMessages = messagesData.resultSizeEstimate || 0;
            } catch (error) {
              console.error(
                `Error getting messages for label ${labelId}:`,
                error
              );
              totalMessages = 0;
            }

            try {
              const threadsData = await gmailApi.getThreadsForLabel(labelId);
              totalThreads = threadsData.resultSizeEstimate || 0;
            } catch (error) {
              console.error(
                `Error getting threads for label ${labelId}:`,
                error
              );
              totalThreads = 0;
            }
          }
          let unreadMessages = 0;
          try {
            const unreadData = await gmailApi.getUnreadMessages(labelId);
            unreadMessages = unreadData.resultSizeEstimate || 0;
          } catch (error) {
            console.error(
              `Error getting unread messages for label ${labelId}:`,
              error
            );
            unreadMessages = 0;
          }
          let unreadThreads = 0;
          try {
            const unreadThreadsData = await gmailApi.getUnreadThreads(labelId);
            unreadThreads = unreadThreadsData.resultSizeEstimate || 0;
          } catch (error) {
            console.error(
              `Error getting unread threads for label ${labelId}:`,
              error
            );
            unreadThreads = 0;
          }

          labelStats[labelId] = {
            id: label.id,
            name: label.name,
            type: label.type,
            messagesTotal: totalMessages,
            messagesUnread: unreadMessages,
            threadsTotal: totalThreads,
            threadsUnread: unreadThreads,
            listVisibility: label.labelListVisibility || "N/A",
            messageVisibility: label.messageListVisibility || "N/A",
          };
        } catch (error) {
          console.error(`Error getting stats for label ${labelId}:`, error);
          // Fallback to 0 values
          labelStats[labelId] = {
            id: label.id,
            name: label.name,
            type: label.type,
            messagesTotal: 0,
            messagesUnread: 0,
            threadsTotal: 0,
            threadsUnread: 0,
            listVisibility: label.labelListVisibility || "N/A",
            messageVisibility: label.messageListVisibility || "N/A",
          };
        }
      }
    }
    const inboxStats = labelStats["INBOX"] || {
      messagesTotal: 0,
      messagesUnread: 0,
      threadsTotal: 0,
      threadsUnread: 0,
    };

    const readMessages = inboxStats.messagesTotal - inboxStats.messagesUnread;
    const readThreads = inboxStats.threadsTotal - inboxStats.threadsUnread;
    const unreadPercentage =
      inboxStats.messagesTotal > 0
        ? (
            (inboxStats.messagesUnread / inboxStats.messagesTotal) *
            100
          ).toFixed(1)
        : "0.0";
    const readPercentage =
      inboxStats.messagesTotal > 0
        ? ((readMessages / inboxStats.messagesTotal) * 100).toFixed(1)
        : "0.0";
    Object.keys(labelStats).forEach((labelId) => {
      if (labelId !== "INBOX") {
        additionalLabels[labelId] = labelStats[labelId];
      }
    });

    const response = {
      inbox: {
        totalMessages: inboxStats.messagesTotal,
        totalThreads: inboxStats.threadsTotal,
        unreadMessages: inboxStats.messagesUnread,
        unreadThreads: inboxStats.threadsUnread,
        readMessages: readMessages,
        readThreads: readThreads,
        unreadPercentage: parseFloat(unreadPercentage),
        readPercentage: parseFloat(readPercentage),
        labelInfo: {
          id: "INBOX",
          name: "INBOX",
          type: "system",
          listVisibility: labelStats["INBOX"]?.listVisibility || "N/A",
          messageVisibility: labelStats["INBOX"]?.messageVisibility || "N/A",
        },
      },
      otherLabels: additionalLabels,
      profile: {
        emailAddress: profileData.emailAddress,
        messagesTotal: profileData.messagesTotal,
        threadsTotal: profileData.threadsTotal,
        historyId: profileData.historyId,
      },
      timestamp: new Date().toISOString(),
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("Error getting Gmail stats:", error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
